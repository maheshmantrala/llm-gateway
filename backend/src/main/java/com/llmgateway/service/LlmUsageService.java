
package com.llmgateway.service;

import com.llmgateway.entity.LlmUsageEntity;
import com.llmgateway.repository.LlmUsageRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class LlmUsageService {

    private final LlmUsageRepository llmUsageRepository;

    public LlmUsageService(LlmUsageRepository llmUsageRepository) {
        this.llmUsageRepository = llmUsageRepository;
    }

    public List<LlmUsageEntity> getUsageHistory(Long userId) {
        return llmUsageRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }
}
