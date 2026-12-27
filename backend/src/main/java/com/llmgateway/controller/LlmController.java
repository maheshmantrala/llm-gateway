
package com.llmgateway.controller;

import com.llmgateway.dto.LlmRequest;
import com.llmgateway.dto.LlmResponse;
import com.llmgateway.service.LlmService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/llm")
public class LlmController {

    private final LlmService llmService;

    public LlmController(LlmService llmService) {
        this.llmService = llmService;
    }

    @PostMapping("/generate")
    public ResponseEntity<LlmResponse> generateResponse(
            @Valid @RequestBody LlmRequest request) {

        LlmResponse response = llmService.generateResponse(request);

        return ResponseEntity.ok(response);
    }
}
