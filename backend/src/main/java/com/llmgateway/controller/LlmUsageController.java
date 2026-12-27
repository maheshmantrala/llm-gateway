
package com.llmgateway.controller;

import com.llmgateway.entity.LlmUsageEntity;
import com.llmgateway.service.LlmUsageService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import com.llmgateway.entity.User;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/llm/usage")
public class LlmUsageController {

    private final LlmUsageService llmUsageService;

    public LlmUsageController(LlmUsageService llmUsageService) {
        this.llmUsageService = llmUsageService;
    }

    @GetMapping
    public ResponseEntity<List<LlmUsageEntity>> getUsageHistory() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        User user = (User) authentication.getPrincipal();

        List<LlmUsageEntity> usageHistory =
                llmUsageService.getUsageHistory(user.getId());

        return ResponseEntity.ok(usageHistory);
    }
}
