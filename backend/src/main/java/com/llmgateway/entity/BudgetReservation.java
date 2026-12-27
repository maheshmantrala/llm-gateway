package com.llmgateway.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "budget_reservations", indexes = {
        @Index(name = "idx_budget_reservations_period_status", columnList = "user_id,budget_period,status")
})
@Getter
@Setter
@NoArgsConstructor
public class BudgetReservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, updatable = false)
    private UUID reservationId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "budget_id", nullable = false)
    private UserBudget budget;

    @Column(name = "budget_period", nullable = false)
    private LocalDate budgetPeriod;

    @Column(nullable = false, precision = 20, scale = 12)
    private BigDecimal reservedAmount;

    @Column(precision = 20, scale = 12)
    private BigDecimal actualAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private BudgetReservationStatus status;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usage_id", unique = true)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private LlmUsageEntity usage;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    private LocalDateTime settledAt;
    private LocalDateTime releasedAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (reservationId == null) reservationId = UUID.randomUUID();
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
