package com.bookkaro.service;

import com.bookkaro.model.Service;
import lombok.RequiredArgsConstructor;
import org.hibernate.Session;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Service search: word and typo tolerant matching, filters and distance
 */
@Component
@RequiredArgsConstructor
public class EnhancedSearchService {

    private final EntityManager entityManager;
    private volatile Boolean typoTolerance;

    private static final double TYPO_THRESHOLD = 0.45;
    private static final Set<String> FILLER_WORDS = Set.of("a", "an", "and", "at", "for", "in", "me", "near", "of", "the");

    // Category may live in the linked category row or in the legacy text column
    private static final String CATEGORY_CONDITION =
            " AND (LOWER(s.category_legacy) = LOWER(:category) OR EXISTS (SELECT 1 FROM categories c " +
            "WHERE c.id = s.category_id AND LOWER(c.name) = LOWER(:category)))";

    /**
     * Search and filter available services. Every argument except the sort and page is optional.
     * sortColumn must come from a fixed whitelist: it is concatenated into the SQL.
     * With a keyword and no explicit sort column, results are ordered by relevance.
     */
    public Page<Service> search(String keyword, String category, String city, String location,
                                BigDecimal minPrice, BigDecimal maxPrice, BigDecimal minRating,
                                String sortColumn, boolean descending, Pageable pageable) {

        boolean hasKeyword = keyword != null && !keyword.trim().isEmpty();
        boolean fuzzy = hasKeyword && typoToleranceAvailable();
        Map<String, Object> parameters = new HashMap<>();
        StringBuilder where = new StringBuilder("FROM services s ");
        if (hasKeyword) {
            where.append("LEFT JOIN categories kc ON kc.id = s.category_id LEFT JOIN vendors kv ON kv.id = s.vendor_id ");
        }
        // Only what an admin has approved is public
        where.append("WHERE s.is_available = true AND s.approval_status = 'APPROVED'");

        if (hasKeyword) {
            appendKeyword(where, parameters, keyword, fuzzy);
        }
        if (category != null && !category.trim().isEmpty()) {
            where.append(CATEGORY_CONDITION);
            parameters.put("category", category);
        }
        if (city != null && !city.trim().isEmpty()) {
            where.append(" AND LOWER(CAST(s.city AS TEXT)) LIKE LOWER(CONCAT('%', :city, '%'))");
            parameters.put("city", city);
        }
        if (location != null && !location.trim().isEmpty()) {
            where.append(" AND LOWER(CAST(s.address AS TEXT)) LIKE LOWER(CONCAT('%', :location, '%'))");
            parameters.put("location", location);
        }
        appendRanges(where, parameters, minPrice, maxPrice, minRating);

        Query countQuery = entityManager.createNativeQuery("SELECT COUNT(*) " + where);
        parameters.forEach(countQuery::setParameter);
        long total = ((Number) countQuery.getSingleResult()).longValue();

        StringBuilder order = new StringBuilder(" ORDER BY ");
        if (sortColumn != null) {
            order.append("s.").append(sortColumn).append(descending ? " DESC" : " ASC");
        } else if (hasKeyword) {
            order.append(relevance(fuzzy)).append(" DESC, s.average_rating DESC");
        } else {
            order.append("s.average_rating DESC");
        }
        order.append(", s.id");

        Query query = entityManager.createNativeQuery("SELECT s.* " + where + order, Service.class);
        parameters.forEach(query::setParameter);
        if (sortColumn == null && hasKeyword) {
            String phrase = keyword.trim().toLowerCase(Locale.ROOT);
            query.setParameter("keyword", phrase);
            query.setParameter("prefix", escapeLike(phrase) + "%");
            query.setParameter("contains", "%" + escapeLike(phrase) + "%");
        }
        query.setFirstResult((int) pageable.getOffset());
        query.setMaxResults(pageable.getPageSize());

        @SuppressWarnings("unchecked")
        List<Service> services = query.getResultList();

        return new PageImpl<>(services, pageable, total);
    }

    private void appendRanges(StringBuilder where, Map<String, Object> parameters,
                              BigDecimal minPrice, BigDecimal maxPrice, BigDecimal minRating) {
        if (minPrice != null) {
            where.append(" AND s.price >= :minPrice");
            parameters.put("minPrice", minPrice);
        }
        if (maxPrice != null) {
            where.append(" AND s.price <= :maxPrice");
            parameters.put("maxPrice", maxPrice);
        }
        if (minRating != null) {
            where.append(" AND s.average_rating >= :minRating");
            parameters.put("minRating", minRating);
        }
    }

    /**
     * Every word of the search must match the service name, category, vendor, city or description.
     * On PostgreSQL a word also matches other forms of itself ("painter", "painting") and small typos.
     */
    private void appendKeyword(StringBuilder where, Map<String, Object> parameters, String keyword, boolean fuzzy) {
        String headline = "LOWER(CONCAT_WS(' ', s.service_name, kc.name, s.category_legacy, kv.business_name, s.city))";
        String everything = "LOWER(CONCAT_WS(' ', s.service_name, kc.name, s.category_legacy, kv.business_name, s.city, s.description))";

        List<String> words = Arrays.stream(keyword.toLowerCase(Locale.ROOT).trim().split("\\s+")).limit(8).toList();
        List<String> meaningful = words.stream().filter(word -> !FILLER_WORDS.contains(word)).toList();
        if (!meaningful.isEmpty()) {
            words = meaningful;
        }

        for (int i = 0; i < words.size(); i++) {
            where.append(" AND (").append(everything).append(" LIKE :like").append(i);
            parameters.put("like" + i, "%" + escapeLike(words.get(i)) + "%");
            if (fuzzy) {
                where.append(" OR to_tsvector('english', ").append(everything)
                        .append(") @@ plainto_tsquery('english', :word").append(i).append(")");
                parameters.put("word" + i, words.get(i));
                // Short words are too alike to guess at
                if (words.get(i).length() >= 4) {
                    where.append(" OR word_similarity(:word").append(i).append(", ").append(headline)
                            .append(") >= ").append(TYPO_THRESHOLD);
                }
            }
            where.append(")");
        }
    }

    /** Higher is better: name matches first, then how well the words and spelling fit */
    private String relevance(boolean fuzzy) {
        String byName = "(CASE WHEN LOWER(s.service_name) = :keyword THEN 4 "
                + "WHEN LOWER(s.service_name) LIKE :prefix THEN 3 "
                + "WHEN LOWER(s.service_name) LIKE :contains THEN 2 ELSE 0 END";
        if (!fuzzy) {
            return byName + ")";
        }
        return byName
                + " + 4 * ts_rank(setweight(to_tsvector('english', COALESCE(s.service_name, '')), 'A')"
                + " || setweight(to_tsvector('english', CONCAT_WS(' ', kc.name, s.category_legacy)), 'B')"
                + " || setweight(to_tsvector('english', COALESCE(s.description, '')), 'D'),"
                + " plainto_tsquery('english', :keyword))"
                + " + 2 * word_similarity(:keyword, LOWER(s.service_name)))";
    }

    private static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    /** Typo tolerance needs PostgreSQL with pg_trgm (scripts/database/upgrade.sql); without it, plain matching */
    private boolean typoToleranceAvailable() {
        Boolean known = typoTolerance;
        if (known == null) {
            boolean postgres = entityManager.unwrap(Session.class).doReturningWork(
                    connection -> "PostgreSQL".equals(connection.getMetaData().getDatabaseProductName()));
            known = postgres && ((Number) entityManager
                    .createNativeQuery("SELECT COUNT(*) FROM pg_extension WHERE extname = 'pg_trgm'")
                    .getSingleResult()).intValue() > 0;
            typoTolerance = known;
        }
        return known;
    }

    /**
     * Search services within a radius using geospatial coordinates
     * This is a basic implementation - can be enhanced with PostGIS
     */
    public Page<Service> searchNearby(double latitude, double longitude, double radiusKm,
                                    String category, BigDecimal minPrice, BigDecimal maxPrice,
                                    BigDecimal minRating, Pageable pageable) {
        
        // Haversine formula for distance calculation
        String distanceCalculation = """
            (6371 * acos(LEAST(1.0,
                cos(radians(:latitude)) * cos(radians(s.latitude)) *
                cos(radians(s.longitude) - radians(:longitude)) +
                sin(radians(:latitude)) * sin(radians(s.latitude))
            )))
            """;

        StringBuilder where = new StringBuilder(
                "FROM services s WHERE s.is_available = true AND s.latitude IS NOT NULL AND s.longitude IS NOT NULL");
        where.append(" AND ").append(distanceCalculation).append(" <= :radiusKm");

        Map<String, Object> parameters = new HashMap<>();
        parameters.put("latitude", latitude);
        parameters.put("longitude", longitude);
        parameters.put("radiusKm", radiusKm);

        if (category != null && !category.trim().isEmpty()) {
            where.append(CATEGORY_CONDITION);
            parameters.put("category", category);
        }
        appendRanges(where, parameters, minPrice, maxPrice, minRating);

        Query query = entityManager.createNativeQuery(
                "SELECT s.* " + where + " ORDER BY " + distanceCalculation + ", s.average_rating DESC", Service.class);
        parameters.forEach(query::setParameter);
        query.setFirstResult((int) pageable.getOffset());
        query.setMaxResults(pageable.getPageSize());

        @SuppressWarnings("unchecked")
        List<Service> services = query.getResultList();

        Query countQuery = entityManager.createNativeQuery("SELECT COUNT(*) " + where);
        parameters.forEach(countQuery::setParameter);
        long total = ((Number) countQuery.getSingleResult()).longValue();

        return new PageImpl<>(services, pageable, total);
    }
}
