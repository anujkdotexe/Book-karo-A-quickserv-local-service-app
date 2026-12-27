package com.bookkaro.service;

import com.bookkaro.model.Service;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Enhanced search service with fuzzy matching and geospatial capabilities
 */
@Component
@RequiredArgsConstructor
public class EnhancedSearchService {

    private final EntityManager entityManager;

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

        StringBuilder where = new StringBuilder("FROM services s WHERE s.is_available = true");
        Map<String, Object> parameters = new HashMap<>();
        boolean hasKeyword = keyword != null && !keyword.trim().isEmpty();

        if (hasKeyword) {
            where.append(" AND ").append(buildFuzzySearchCondition());
            parameters.put("keyword", keyword.trim().toLowerCase());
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
            order.append(buildRelevanceOrdering()).append(", s.average_rating DESC");
        } else {
            order.append("s.average_rating DESC");
        }
        order.append(", s.id");

        Query query = entityManager.createNativeQuery("SELECT s.* " + where + order, Service.class);
        parameters.forEach(query::setParameter);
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
     * Build fuzzy search condition using PostgreSQL similarity
     */
    private String buildFuzzySearchCondition() {
        return """
            (
                LOWER(s.service_name) = LOWER(:keyword) OR
                LOWER(s.category_legacy) = LOWER(:keyword) OR
                
                LOWER(s.service_name) LIKE LOWER(CONCAT(:keyword, '%')) OR
                LOWER(s.category_legacy) LIKE LOWER(CONCAT(:keyword, '%')) OR
                
                LOWER(s.service_name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
                LOWER(s.description) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
                LOWER(s.category_legacy) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
                
                (LENGTH(:keyword) > 3 AND (
                    LOWER(s.service_name) LIKE LOWER(CONCAT(SUBSTRING(:keyword, 1, LENGTH(:keyword)-1), '%')) OR
                    LOWER(s.service_name) LIKE LOWER(CONCAT('%', SUBSTRING(:keyword, 2), '%'))
                ))
            )
            """;
    }

    /**
     * Build relevance ordering for fuzzy search results
     */
    private String buildRelevanceOrdering() {
        return """
            CASE
                WHEN LOWER(s.service_name) = LOWER(:keyword) THEN 1
                WHEN LOWER(s.category_legacy) = LOWER(:keyword) THEN 2
                WHEN LOWER(s.service_name) LIKE LOWER(CONCAT(:keyword, '%')) THEN 3
                WHEN LOWER(s.category_legacy) LIKE LOWER(CONCAT(:keyword, '%')) THEN 4
                WHEN LOWER(s.service_name) LIKE LOWER(CONCAT('%', :keyword, '%')) THEN 5
                WHEN LOWER(s.description) LIKE LOWER(CONCAT('%', :keyword, '%')) THEN 6
                WHEN LOWER(s.category_legacy) LIKE LOWER(CONCAT('%', :keyword, '%')) THEN 7
                ELSE 8
            END
            """;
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
