
package com.llmgateway.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.HashMap;
import java.util.Map;
import java.math.BigDecimal;

@Configuration
public class ModelPricingConfig {

    @Bean
    public Map<String, ModelPricing> modelPricingMap() {

        Map<String, ModelPricing> pricingMap = new HashMap<>();

        // OpenAI standard API text-token rates: $0.40 input and $1.60 output per 1M tokens.
        // Source: https://developers.openai.com/api/docs/models/gpt-4.1-mini
        ModelPricing gpt41Mini = new ModelPricing();
        gpt41Mini.setInputPricePerMillionTokens(new BigDecimal("0.40"));
        gpt41Mini.setOutputPricePerMillionTokens(new BigDecimal("1.60"));

        pricingMap.put("gpt-4.1-mini", gpt41Mini);

        return pricingMap;
    }
}
