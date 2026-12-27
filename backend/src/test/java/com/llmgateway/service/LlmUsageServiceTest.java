
package com.llmgateway.service;

import com.llmgateway.entity.LlmUsageEntity;
import com.llmgateway.repository.LlmUsageRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import java.util.List;

@ExtendWith(MockitoExtension.class)
class LlmUsageServiceTest {

    @Mock
    private LlmUsageRepository llmUsageRepository;

    @InjectMocks
    private LlmUsageService llmUsageService;

    @Test
    void shouldReadUsageCreatedByReservationSettlement() {

        LlmUsageEntity usage = new LlmUsageEntity();
        usage.setUserId(1L);
        usage.setModel("gpt-4.1-mini");
        usage.setProvider("OpenAI");
        usage.setPromptTokens(14);
        usage.setCompletionTokens(159);
        usage.setTotalTokens(173);
        when(llmUsageRepository.findByUserIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(usage));

        assertEquals(usage, llmUsageService.getUsageHistory(1L).get(0));
        verify(llmUsageRepository).findByUserIdOrderByCreatedAtDesc(1L);
    }
}
