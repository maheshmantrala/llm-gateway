package com.llmgateway.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LlmProviderResponse {

    private String model;
    private String content;
    private LlmUsage usage;
}