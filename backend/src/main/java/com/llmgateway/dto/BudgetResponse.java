package com.llmgateway.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class BudgetResponse {

    private Long userId;
    private BigDecimal monthlyLimit;
    private BigDecimal usedAmount;
    private BigDecimal remainingAmount;
    private String currency;
}