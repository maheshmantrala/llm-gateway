package com.llmgateway.repository;

import com.llmgateway.entity.BudgetReservation;
import com.llmgateway.entity.BudgetReservationStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

public interface BudgetReservationRepository extends JpaRepository<BudgetReservation, Long> {

    @Transactional
    long deleteByUserId(Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from BudgetReservation r where r.reservationId = :reservationId")
    Optional<BudgetReservation> findByReservationIdForUpdate(@Param("reservationId") UUID reservationId);

    Optional<BudgetReservation> findByReservationId(UUID reservationId);

    @Query("select coalesce(sum(r.reservedAmount), 0) from BudgetReservation r " +
            "where r.userId = :userId and r.status in :statuses")
    BigDecimal sumActiveReservedByUserId(@Param("userId") Long userId,
                                         @Param("statuses") Collection<BudgetReservationStatus> statuses);
}
