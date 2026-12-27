package com.llmgateway.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LlmUsage {

    private int promptTokens;
    private int completionTokens;
    private int totalTokens;
}