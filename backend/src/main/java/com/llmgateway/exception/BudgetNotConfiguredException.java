package com.llmgateway.exception;

public class BudgetNotConfiguredException extends RuntimeException {
    public BudgetNotConfiguredException() {
        super("Budget is not configured for this user");
    }
}
