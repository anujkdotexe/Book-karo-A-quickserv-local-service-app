package com.bookkaro.repository;

import com.bookkaro.model.CartItem;
import com.bookkaro.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    
    List<CartItem> findByUserId(Long userId);
    
    Optional<CartItem> findByUserAndService_Id(User user, Long serviceId);
    
    void deleteByUserId(Long userId);
    
    long countByUserId(Long userId);

    @org.springframework.data.jpa.repository.Query(
            "SELECT c FROM CartItem c JOIN FETCH c.service s LEFT JOIN FETCH s.category " +
            "LEFT JOIN FETCH s.vendor v LEFT JOIN FETCH v.user WHERE c.user.id = :userId ORDER BY c.id")
    List<CartItem> findWithDetailsByUserId(@org.springframework.data.repository.query.Param("userId") Long userId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("DELETE FROM CartItem c WHERE c.service.id = :serviceId")
    int deleteByServiceId(@org.springframework.data.repository.query.Param("serviceId") Long serviceId);
}
