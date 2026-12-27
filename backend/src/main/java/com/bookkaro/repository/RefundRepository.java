package com.bookkaro.repository;

import com.bookkaro.model.Refund;
import com.bookkaro.model.Refund.RefundStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface RefundRepository extends JpaRepository<Refund, Long> {
    
    Optional<Refund> findByBookingId(Long bookingId);

    // [booking created at, amount] of money returned on bookings that still count as revenue
    @Query("SELECT r.booking.createdAt, r.amount FROM Refund r " +
           "WHERE r.status = com.bookkaro.model.Refund$RefundStatus.COMPLETED " +
           "AND r.booking.status = com.bookkaro.model.Booking$BookingStatus.COMPLETED")
    List<Object[]> findRefundsOnCompletedBookings();
    
    List<Refund> findByBooking_User_Email(String userEmail);
    
    Page<Refund> findByStatus(RefundStatus status, Pageable pageable);
    
    // Count by refund status
    Long countByStatus(RefundStatus status);
    
    // Sum amount by refund status
    @Query("SELECT SUM(r.amount) FROM Refund r WHERE r.status = :status")
    BigDecimal sumAmountByStatus(@Param("status") RefundStatus status);
}
