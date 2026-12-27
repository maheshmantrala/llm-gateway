package com.llmgateway.service;

import com.llmgateway.entity.BudgetReservation;
import com.llmgateway.entity.BudgetReservationStatus;
import com.llmgateway.entity.LlmUsageEntity;
import com.llmgateway.entity.UserBudget;
import com.llmgateway.exception.BudgetExceededException;
import com.llmgateway.repository.BudgetReservationRepository;
import com.llmgateway.repository.LlmUsageRepository;
import com.llmgateway.repository.UserBudgetRepository;
import jakarta.persistence.LockModeType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Lock;

import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class BudgetReservationServiceTest {
    private UserBudgetRepository budgets;
    private BudgetReservationRepository reservations;
    private LlmUsageRepository usages;
    private BudgetReservationService service;
    private UserBudget budget;

    @BeforeEach
    void setUp() {
        budgets = mock(UserBudgetRepository.class);
        reservations = mock(BudgetReservationRepository.class);
        usages = mock(LlmUsageRepository.class);
        service = new BudgetReservationService(budgets, reservations, usages);
        budget = new UserBudget();
        budget.setId(3L);
        budget.setUserId(9L);
        budget.setMonthlyLimit(new BigDecimal("1.000000"));
        when(budgets.findByUserIdForUpdate(9L)).thenReturn(Optional.of(budget));
        when(usages.sumCostForPeriod(eq(9L), any(), any())).thenReturn(BigDecimal.ZERO);
        when(reservations.sumActiveReservedByUserId(eq(9L), anyCollection())).thenReturn(BigDecimal.ZERO);
        when(reservations.save(any(BudgetReservation.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void successfullyReservesAndIncludesBothActiveStatuses() {
        UUID id = service.reserve(9L, new BigDecimal("0.250000000000"));

        assertNotNull(id);
        verify(budgets).findByUserIdForUpdate(9L);
        verify(reservations).save(argThat(r -> r.getStatus() == BudgetReservationStatus.RESERVED
                && r.getReservedAmount().compareTo(new BigDecimal("0.25")) == 0
                && r.getBudget() == budget));
        verify(reservations).sumActiveReservedByUserId(eq(9L),
                eq(List.of(BudgetReservationStatus.RESERVED, BudgetReservationStatus.UNKNOWN)));
    }

    @Test
    void rejectsWhenCommittedUsageAndPendingReservationsLeaveInsufficientFunds() {
        when(usages.sumCostForPeriod(eq(9L), any(), any())).thenReturn(new BigDecimal("0.60"));
        when(reservations.sumActiveReservedByUserId(eq(9L), anyCollection())).thenReturn(new BigDecimal("0.30"));

        assertThrows(BudgetExceededException.class,
                () -> service.reserve(9L, new BigDecimal("0.11")));
        verify(reservations, never()).save(any());
    }

    @Test
    void rejectsNextReservationWhenActualMonthlyUsageAlreadyExceedsBudget() {
        when(usages.sumCostForPeriod(eq(9L), any(), any())).thenReturn(new BigDecimal("1.25"));

        assertThrows(BudgetExceededException.class,
                () -> service.reserve(9L, new BigDecimal("0.000001")));
        verify(reservations, never()).save(any());
    }

    @Test
    void successfulSettlementPersistsFullActualCostEvenAboveReservation() {
        UUID id = UUID.randomUUID();
        BudgetReservation reservation = reservation(id, BudgetReservationStatus.RESERVED);
        when(reservations.findByReservationId(id)).thenReturn(Optional.of(reservation));
        when(reservations.findByReservationIdForUpdate(id)).thenReturn(Optional.of(reservation));
        when(usages.saveAndFlush(any())).thenAnswer(invocation -> {
            LlmUsageEntity usage = invocation.getArgument(0);
            usage.setId(55L);
            return usage;
        });
        LlmUsageEntity usage = usage();
        BigDecimal actual = new BigDecimal("1.25");

        LlmUsageEntity settled = service.settle(id, usage, actual);

        assertEquals(55L, settled.getId());
        assertEquals(id, settled.getReservationId());
        assertEquals(BudgetReservationStatus.SETTLED, reservation.getStatus());
        assertEquals(actual, reservation.getActualAmount());
        assertEquals(55L, reservation.getUsage().getId());
    }

    @Test
    void repeatedSettlementReturnsExistingUsageWithoutDuplicateInsert() {
        UUID id = UUID.randomUUID();
        BudgetReservation reservation = reservation(id, BudgetReservationStatus.SETTLED);
        LlmUsageEntity existing = usage();
        existing.setId(55L);
        reservation.setUsage(existing);
        when(reservations.findByReservationId(id)).thenReturn(Optional.of(reservation));
        when(reservations.findByReservationIdForUpdate(id)).thenReturn(Optional.of(reservation));
        when(usages.findById(55L)).thenReturn(Optional.of(existing));

        assertSame(existing, service.settle(id, usage(), new BigDecimal("0.1")));
        verify(usages, never()).saveAndFlush(any());
    }

    @Test
    void definiteFailureReleasesButUnknownReservationRemainsActive() {
        UUID id = UUID.randomUUID();
        BudgetReservation reservation = reservation(id, BudgetReservationStatus.RESERVED);
        when(reservations.findByReservationId(id)).thenReturn(Optional.of(reservation));
        when(reservations.findByReservationIdForUpdate(id)).thenReturn(Optional.of(reservation));

        service.release(id);
        assertEquals(BudgetReservationStatus.RELEASED, reservation.getStatus());

        UUID unknownId = UUID.randomUUID();
        BudgetReservation unknown = reservation(unknownId, BudgetReservationStatus.RESERVED);
        when(reservations.findByReservationId(unknownId)).thenReturn(Optional.of(unknown));
        when(reservations.findByReservationIdForUpdate(unknownId)).thenReturn(Optional.of(unknown));
        service.markUnknown(unknownId);
        assertEquals(BudgetReservationStatus.UNKNOWN, unknown.getStatus());
        verify(reservations).save(argThat(r -> r.getReservationId().equals(unknownId)
                && r.getStatus() == BudgetReservationStatus.UNKNOWN));
    }

    @Test
    void budgetRepositoryUsesPessimisticWriteLock() throws Exception {
        Method method = UserBudgetRepository.class.getMethod("findByUserIdForUpdate", Long.class);
        assertEquals(LockModeType.PESSIMISTIC_WRITE, method.getAnnotation(Lock.class).value());
    }

    private BudgetReservation reservation(UUID id, BudgetReservationStatus status) {
        BudgetReservation reservation = new BudgetReservation();
        reservation.setReservationId(id);
        reservation.setUserId(9L);
        reservation.setBudget(budget);
        reservation.setBudgetPeriod(LocalDate.now().withDayOfMonth(1));
        reservation.setReservedAmount(new BigDecimal("0.20"));
        reservation.setStatus(status);
        return reservation;
    }

    private LlmUsageEntity usage() {
        LlmUsageEntity usage = new LlmUsageEntity();
        usage.setUserId(9L);
        usage.setModel("gpt-4.1-mini");
        usage.setProvider("OpenAI");
        usage.setPromptTokens(10);
        usage.setCompletionTokens(20);
        usage.setTotalTokens(30);
        usage.setEstimatedCost(new BigDecimal("1.25"));
        return usage;
    }
}
