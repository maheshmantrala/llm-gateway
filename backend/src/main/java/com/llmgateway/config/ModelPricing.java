package com.llmgateway.config;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class ModelPricing {

    private BigDecimal inputPricePerMillionTokens;
    private BigDecimal outputPricePerMillionTokens;
}
