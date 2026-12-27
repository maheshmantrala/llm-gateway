
package com.llmgateway.service;

import com.llmgateway.entity.LlmUsageEntity;
import com.llmgateway.repository.LlmUsageRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import java.math.BigDecimal;

@ExtendWith(MockitoExtension.class)
class LlmUsageHistoryTest {

    @Mock
    private LlmUsageRepository llmUsageRepository;

    @InjectMocks
    private LlmUsageService llmUsageService;

    @Test
    void shouldReturnUsageHistoryForSpecificUser() {

        Long userId = 1L;

        LlmUsageEntity usage = new LlmUsageEntity();
        usage.setUserId(userId);
        usage.setModel("gpt-4.1-mini");
        usage.setProvider("OpenAI");
        usage.setTotalTokens(173);
        usage.setEstimatedCost(new BigDecimal("0.000260000000"));

        when(llmUsageRepository
                .findByUserIdOrderByCreatedAtDesc(userId))
                .thenReturn(List.of(usage));

        List<LlmUsageEntity> result =
                llmUsageService.getUsageHistory(userId);

        assertEquals(1, result.size());
        assertEquals(userId, result.get(0).getUserId());
        assertEquals(173, result.get(0).getTotalTokens());

        verify(llmUsageRepository)
                .findByUserIdOrderByCreatedAtDesc(userId);
    }
}
