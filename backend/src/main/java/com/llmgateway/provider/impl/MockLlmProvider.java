
package com.llmgateway.provider.impl;

import com.llmgateway.dto.LlmProviderResponse;
import com.llmgateway.dto.LlmUsage;
import com.llmgateway.provider.LlmProvider;
import org.springframework.stereotype.Component;

@Component
public class MockLlmProvider implements LlmProvider {

    @Override
    public LlmProviderResponse generateResponse(
            String prompt,
            String model,
            Integer maxTokens) {

        LlmUsage usage = new LlmUsage();
        usage.setPromptTokens(10);

        int completionTokens = Math.min(20, maxTokens);

        usage.setCompletionTokens(completionTokens);
        usage.setTotalTokens(10 + completionTokens);

        LlmProviderResponse response = new LlmProviderResponse();
        response.setModel(model);
        response.setContent("Mock AI Response: " + prompt);
        response.setUsage(usage);

        return response;
    }
}
