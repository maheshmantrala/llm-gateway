
package com.llmgateway.service;

import com.llmgateway.dto.BudgetRequest;
import com.llmgateway.dto.BudgetResponse;
import com.llmgateway.entity.UserBudget;
import com.llmgateway.entity.BudgetReservationStatus;
import com.llmgateway.exception.BudgetExceededException;
import com.llmgateway.exception.BudgetNotConfiguredException;
import com.llmgateway.repository.LlmUsageRepository;
import com.llmgateway.repository.UserBudgetRepository;
import com.llmgateway.repository.BudgetReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UserBudgetService {

    private final UserBudgetRepository userBudgetRepository;
    private final LlmUsageRepository llmUsageRepository;
    private final BudgetReservationRepository reservationRepository;

    @Transactional
    public BudgetResponse setBudget(Long userId, BudgetRequest request) {

        UserBudget budget = userBudgetRepository
                .findByUserIdForUpdate(userId)
                .orElseGet(UserBudget::new);

        budget.setUserId(userId);
        budget.setMonthlyLimit(request.getMonthlyLimit());
        budget.setCurrency("USD");

        UserBudget savedBudget = userBudgetRepository.save(budget);

        return buildBudgetResponse(savedBudget);
    }

    @Transactional(readOnly = true)
    public BudgetResponse getBudget(Long userId) {

        UserBudget budget = userBudgetRepository.findByUserId(userId)
                .orElseThrow(BudgetNotConfiguredException::new);

        return buildBudgetResponse(budget);
    }

    private BudgetResponse buildBudgetResponse(UserBudget budget) {

        YearMonth currentMonth = YearMonth.now();

        LocalDateTime startDate = currentMonth.atDay(1).atStartOfDay();
        LocalDateTime endDate = currentMonth.plusMonths(1)
                .atDay(1).atStartOfDay();

        BigDecimal usedAmount = llmUsageRepository.sumCostForPeriod(
                budget.getUserId(), startDate, endDate);
        if (usedAmount == null) usedAmount = BigDecimal.ZERO;
        usedAmount = usedAmount.setScale(12, RoundingMode.HALF_UP);

        BigDecimal pendingAmount = reservationRepository.sumActiveReservedByUserId(
                budget.getUserId(),
                List.of(BudgetReservationStatus.RESERVED, BudgetReservationStatus.UNKNOWN));
        if (pendingAmount == null) pendingAmount = BigDecimal.ZERO;

        BigDecimal remainingAmount = budget.getMonthlyLimit()
                .subtract(usedAmount)
                .subtract(pendingAmount)
                .max(BigDecimal.ZERO)
                .setScale(12, RoundingMode.HALF_UP);

        return new BudgetResponse(
                budget.getUserId(),
                budget.getMonthlyLimit(),
                usedAmount,
                remainingAmount,
                budget.getCurrency()
        );

    }
    @Transactional(readOnly = true)
    public void validateBudget(Long userId) {

        BudgetResponse budget = getBudget(userId);

        if (budget.getRemainingAmount()
                .compareTo(BigDecimal.ZERO) <= 0) {

            throw new BudgetExceededException(
                    "Monthly budget exceeded. Contact an administrator to increase your budget."
            );
        }
    }
}
