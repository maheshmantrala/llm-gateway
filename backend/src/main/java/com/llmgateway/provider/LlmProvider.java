package com.llmgateway.provider;

import com.llmgateway.dto.LlmProviderResponse;

public interface LlmProvider {

    LlmProviderResponse generateResponse(
            String prompt,
            String model,
            Integer maxTokens
    );
}