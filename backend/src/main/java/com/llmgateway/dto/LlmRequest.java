
package com.llmgateway.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LlmRequest {

    @NotBlank(message = "Prompt is required")
    private String prompt;

    private String model;

    @NotNull(message = "maxTokens is required")
    @Min(value = 1, message = "maxTokens must be at least 1")
    @Max(value = 1000, message = "maxTokens cannot exceed 1000")
    private Integer maxTokens = 500;
}
