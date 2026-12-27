package com.llmgateway.exception;

public class ModelPricingNotConfiguredException extends RuntimeException {
    public ModelPricingNotConfiguredException(String model) {
        super("Pricing is not configured for model: " + model);
    }
}
