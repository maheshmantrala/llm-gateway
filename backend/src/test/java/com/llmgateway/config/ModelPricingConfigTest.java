package com.llmgateway.config;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class ModelPricingConfigTest {
    @Test
    void configuresVerifiedGpt41MiniInputAndOutputRates() {
        ModelPricing pricing = new ModelPricingConfig().modelPricingMap().get("gpt-4.1-mini");
        assertNotNull(pricing);
        assertEquals(new java.math.BigDecimal("0.40"), pricing.getInputPricePerMillionTokens());
        assertEquals(new java.math.BigDecimal("1.60"), pricing.getOutputPricePerMillionTokens());
    }
}
