package com.llmgateway.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LlmResponse {

    private String model;
    private String response;
    private String provider;
    private LlmUsage usage;
    private double estimatedCost;
}