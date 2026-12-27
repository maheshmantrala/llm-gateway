package com.llmgateway.service;

import com.llmgateway.config.ModelPricing;
import com.llmgateway.dto.LlmUsage;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import java.math.BigDecimal;

class CostCalculationServiceTest {

    @Test
    void shouldCalculateCostCorrectly() {

        ModelPricing pricing = new ModelPricing();
        pricing.setInputPricePerMillionTokens(new BigDecimal("0.40"));
        pricing.setOutputPricePerMillionTokens(new BigDecimal("1.60"));

        LlmUsage usage = new LlmUsage();
        usage.setPromptTokens(14);
        usage.setCompletionTokens(159);
        usage.setTotalTokens(173);

        CostCalculationService service = new CostCalculationService();

        BigDecimal cost = service.calculateCost(usage, pricing);

        assertEquals(new BigDecimal("0.000260000000"), cost);
    }
}
