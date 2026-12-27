package com.llmgateway.service;

import com.llmgateway.entity.BudgetReservation;
import com.llmgateway.entity.BudgetReservationStatus;
import com.llmgateway.entity.LlmUsageEntity;
import com.llmgateway.entity.UserBudget;
import com.llmgateway.exception.BudgetExceededException;
import com.llmgateway.exception.BudgetNotConfiguredException;
import com.llmgateway.repository.BudgetReservationRepository;
import com.llmgateway.repository.LlmUsageRepository;
import com.llmgateway.repository.UserBudgetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BudgetReservationService {

    private static final List<BudgetReservationStatus> ACTIVE_STATUSES =
            List.of(BudgetReservationStatus.RESERVED, BudgetReservationStatus.UNKNOWN);

    private final UserBudgetRepository userBudgetRepository;
    private final BudgetReservationRepository reservationRepository;
    private final LlmUsageRepository usageRepository;

    @Transactional
    public UUID reserve(Long userId, BigDecimal amount) {
        if (amount == null || amount.signum() < 0) {
            throw new IllegalArgumentException("Reservation amount must be non-negative");
        }

        UserBudget budget = userBudgetRepository.findByUserIdForUpdate(userId)
                .orElseThrow(BudgetNotConfiguredException::new);
        YearMonth month = YearMonth.now();
        LocalDate period = month.atDay(1);
        LocalDateTime start = period.atStartOfDay();
        LocalDateTime end = month.plusMonths(1).atDay(1).atStartOfDay();

        BigDecimal committed = usageRepository.sumCostForPeriod(userId, start, end);
        BigDecimal pending = reservationRepository.sumActiveReservedByUserId(userId, ACTIVE_STATUSES);
        BigDecimal available = budget.getMonthlyLimit().subtract(committed).subtract(pending);
        if (available.compareTo(amount) < 0) {
            throw new BudgetExceededException("Insufficient available monthly budget for this request.");
        }

        BudgetReservation reservation = new BudgetReservation();
        reservation.setUserId(userId);
        reservation.setBudget(budget);
        reservation.setBudgetPeriod(period);
        reservation.setReservedAmount(amount);
        reservation.setStatus(BudgetReservationStatus.RESERVED);
        reservation.setReservationId(UUID.randomUUID());
        return reservationRepository.save(reservation).getReservationId();
    }

    @Transactional
    public LlmUsageEntity settle(UUID reservationId, LlmUsageEntity usage, BigDecimal actualAmount) {
        BudgetReservation reservation = lockReservationAndBudget(reservationId);
        if (reservation.getStatus() == BudgetReservationStatus.SETTLED) {
            if (reservation.getUsage() == null) {
                throw new IllegalStateException("Settled reservation has no usage record");
            }
            return reservation.getUsage();
        }
        if (reservation.getStatus() == BudgetReservationStatus.RELEASED) {
            throw new IllegalStateException("Released reservation cannot be settled");
        }

        usage.setReservationId(reservationId);
        LlmUsageEntity savedUsage = usageRepository.saveAndFlush(usage);
        reservation.setActualAmount(actualAmount);
        reservation.setUsage(savedUsage);
        reservation.setSettledAt(LocalDateTime.now());
        reservation.setStatus(BudgetReservationStatus.SETTLED);
        reservationRepository.save(reservation);
        return savedUsage;
    }

    @Transactional
    public void release(UUID reservationId) {
        BudgetReservation reservation = lockReservationAndBudget(reservationId);
        if (reservation.getStatus() == BudgetReservationStatus.RELEASED) return;
        if (reservation.getStatus() != BudgetReservationStatus.RESERVED) {
            throw new IllegalStateException("Only a reserved request with a definite failure can be released");
        }
        reservation.setStatus(BudgetReservationStatus.RELEASED);
        reservation.setReleasedAt(LocalDateTime.now());
        reservationRepository.save(reservation);
    }

    @Transactional
    public void markUnknown(UUID reservationId) {
        BudgetReservation reservation = lockReservationAndBudget(reservationId);
        if (reservation.getStatus() == BudgetReservationStatus.RESERVED) {
            reservation.setStatus(BudgetReservationStatus.UNKNOWN);
            reservationRepository.save(reservation);
        }
    }

    private BudgetReservation lockReservationAndBudget(UUID reservationId) {
        BudgetReservation found = reservationRepository.findByReservationId(reservationId)
                .orElseThrow(() -> new IllegalStateException("Budget reservation not found"));
        userBudgetRepository.findByUserIdForUpdate(found.getUserId())
                .orElseThrow(BudgetNotConfiguredException::new);
        // Re-read under the budget lock to preserve the common budget-then-reservation lock order.
        return reservationRepository.findByReservationIdForUpdate(reservationId)
                .orElseThrow(() -> new IllegalStateException("Budget reservation not found"));
    }
}
