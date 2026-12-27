package com.llmgateway.service;

import com.llmgateway.config.ModelPricing;
import com.llmgateway.dto.LlmProviderResponse;
import com.llmgateway.dto.LlmRequest;
import com.llmgateway.dto.LlmUsage;
import com.llmgateway.entity.User;
import com.llmgateway.exception.DefiniteProviderFailureException;
import com.llmgateway.exception.InvalidLlmRequestException;
import com.llmgateway.exception.UncertainProviderOutcomeException;
import com.llmgateway.provider.LlmProvider;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LlmServiceTest {

    @Mock private LlmProvider provider;
    @Mock private CostCalculationService costs;
    @Mock private BudgetReservationService reservations;

    private LlmService service;
    private ModelPricing pricing;

    @BeforeEach
    void setUp() {
        pricing = new ModelPricing();
        pricing.setInputPricePerMillionTokens(new BigDecimal("0.40"));
        pricing.setOutputPricePerMillionTokens(new BigDecimal("1.60"));
        service = new LlmService(provider, costs, Map.of("gpt-4.1-mini", pricing), reservations);
        User user = new User();
        user.setId(17L);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, java.util.List.of()));
        lenient().when(costs.estimateInputTokens("prompt")).thenReturn(2);
        lenient().when(costs.estimateRequestCost(2, 10, pricing)).thenReturn(new BigDecimal("0.000017000000"));
        lenient().when(reservations.reserve(eq(17L), any())).thenReturn(UUID.randomUUID());
    }

    @AfterEach
    void cleanSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void reservesThenPersistsSuccessfulActualUsage() {
        LlmRequest request = request(10);
        LlmUsage usage = new LlmUsage();
        usage.setPromptTokens(8);
        usage.setCompletionTokens(3);
        usage.setTotalTokens(11);
        LlmProviderResponse result = new LlmProviderResponse();
        result.setModel("gpt-4.1-mini");
        result.setContent("answer");
        result.setUsage(usage);
        when(provider.generateResponse("prompt", "gpt-4.1-mini", 10)).thenReturn(result);
        when(costs.calculateCost(usage, pricing)).thenReturn(new BigDecimal("0.000008000000"));

        service.generateResponse(request);

        verify(reservations).reserve(eq(17L), eq(new BigDecimal("0.000017000000")));
        verify(provider, times(1)).generateResponse("prompt", "gpt-4.1-mini", 10);
        verify(reservations).settle(any(UUID.class), any(), eq(new BigDecimal("0.000008000000")));
        verify(reservations, never()).release(any());
    }

    @Test
    void definiteProviderFailureReleasesReservation() {
        when(provider.generateResponse(anyString(), anyString(), anyInt()))
                .thenThrow(new DefiniteProviderFailureException());

        assertThrows(DefiniteProviderFailureException.class, () -> service.generateResponse(request(10)));

        verify(reservations).release(any(UUID.class));
        verify(reservations, never()).markUnknown(any());
        verify(provider, times(1)).generateResponse("prompt", "gpt-4.1-mini", 10);
    }

    @Test
    void uncertainProviderTimeoutKeepsReservationUnknownAndDoesNotRetry() {
        when(provider.generateResponse(anyString(), anyString(), anyInt()))
                .thenThrow(new UncertainProviderOutcomeException());

        assertThrows(UncertainProviderOutcomeException.class, () -> service.generateResponse(request(10)));

        verify(reservations).markUnknown(any(UUID.class));
        verify(reservations, never()).release(any());
        verify(provider, times(1)).generateResponse("prompt", "gpt-4.1-mini", 10);
    }

    @Test
    void settlementFailureAfterProviderSuccessRetainsReservationAsUnknown() {
        LlmUsage usage = new LlmUsage();
        usage.setPromptTokens(8);
        usage.setCompletionTokens(3);
        usage.setTotalTokens(11);
        LlmProviderResponse result = new LlmProviderResponse();
        result.setModel("gpt-4.1-mini");
        result.setContent("answer");
        result.setUsage(usage);
        when(provider.generateResponse("prompt", "gpt-4.1-mini", 10)).thenReturn(result);
        when(costs.calculateCost(usage, pricing)).thenReturn(new BigDecimal("0.000008000000"));
        doThrow(new IllegalStateException("database unavailable"))
                .when(reservations).settle(any(UUID.class), any(), any());

        assertThrows(UncertainProviderOutcomeException.class,
                () -> service.generateResponse(request(10)));

        verify(reservations).markUnknown(any(UUID.class));
        verify(reservations, never()).release(any());
        verify(provider, times(1)).generateResponse("prompt", "gpt-4.1-mini", 10);
    }

    @Test
    void explicitlyNullMaxTokensIsRejectedBeforeReservation() {
        LlmRequest request = request(10);
        request.setMaxTokens(null);

        assertThrows(InvalidLlmRequestException.class, () -> service.generateResponse(request));
        verifyNoInteractions(reservations, provider);
    }

    @Test
    void defaultMaxTokensIsUsedWhenOmitted() {
        LlmRequest request = new LlmRequest();
        request.setPrompt("prompt");
        assertEquals(500, request.getMaxTokens());
    }

    private LlmRequest request(int maxTokens) {
        LlmRequest request = new LlmRequest();
        request.setPrompt("prompt");
        request.setModel("gpt-4.1-mini");
        request.setMaxTokens(maxTokens);
        return request;
    }
}
