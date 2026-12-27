package com.llmgateway.service;

import com.llmgateway.config.ModelPricing;
import com.llmgateway.dto.LlmUsage;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class CostCalculationService {

    private static final BigDecimal TOKENS_PER_MILLION = BigDecimal.valueOf(1_000_000L);

    public BigDecimal calculateCost(
            LlmUsage usage,
            ModelPricing pricing) {

        BigDecimal inputCost = BigDecimal.valueOf(usage.getPromptTokens())
                .multiply(pricing.getInputPricePerMillionTokens());
        BigDecimal outputCost = BigDecimal.valueOf(usage.getCompletionTokens())
                .multiply(pricing.getOutputPricePerMillionTokens());
        return inputCost.add(outputCost)
                .divide(TOKENS_PER_MILLION, 12, RoundingMode.HALF_UP);
    }
    public BigDecimal estimateRequestCost(
            int estimatedInputTokens,
            int maxOutputTokens,
            ModelPricing pricing) {

        BigDecimal inputCost = BigDecimal.valueOf(estimatedInputTokens)
                .multiply(pricing.getInputPricePerMillionTokens());
        BigDecimal outputCost = BigDecimal.valueOf(maxOutputTokens)
                .multiply(pricing.getOutputPricePerMillionTokens());
        return inputCost.add(outputCost)
                .divide(TOKENS_PER_MILLION, 12, RoundingMode.HALF_UP);
    }
    public int estimateInputTokens(String prompt) {
        return (int) Math.ceil(prompt.length() / 4.0);
    }
}
