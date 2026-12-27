package com.llmgateway.service;

import com.llmgateway.config.ModelPricing;
import com.llmgateway.dto.LlmRequest;
import com.llmgateway.entity.User;
import com.llmgateway.exception.DefiniteProviderFailureException;
import com.llmgateway.exception.ProviderFailureType;
import com.llmgateway.exception.UncertainProviderOutcomeException;
import com.llmgateway.provider.LlmProvider;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LlmProviderReservationLifecycleTest {

    @Mock private LlmProvider provider;
    @Mock private CostCalculationService costs;
    @Mock private BudgetReservationService reservations;

    private LlmService service;
    private ModelPricing pricing;
    private UUID reservationId;

    @BeforeEach
    void setUp() {
        pricing = new ModelPricing();
        pricing.setInputPricePerMillionTokens(new BigDecimal("0.40"));
        pricing.setOutputPricePerMillionTokens(new BigDecimal("1.60"));
        service = new LlmService(provider, costs, Map.of("gpt-4.1-mini", pricing), reservations);
        User user = new User();
        user.setId(45L);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, java.util.List.of()));
        reservationId = UUID.randomUUID();
        when(costs.estimateInputTokens("prompt")).thenReturn(2);
        when(costs.estimateRequestCost(2, 10, pricing)).thenReturn(new BigDecimal("0.000017"));
        when(reservations.reserve(45L, new BigDecimal("0.000017"))).thenReturn(reservationId);
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @ParameterizedTest
    @MethodSource("providerFailures")
    void routesEachProviderFailureToCorrectReservationState(FailureCase failureCase) {
        when(provider.generateResponse("prompt", "gpt-4.1-mini", 10))
                .thenThrow(failureCase.exception());
        LlmRequest request = new LlmRequest();
        request.setPrompt("prompt");
        request.setModel("gpt-4.1-mini");
        request.setMaxTokens(10);

        assertThrows(RuntimeException.class, () -> service.generateResponse(request));

        if (failureCase.definite()) {
            verify(reservations).release(reservationId);
            verify(reservations, never()).markUnknown(any());
        } else {
            verify(reservations).markUnknown(reservationId);
            verify(reservations, never()).release(any());
        }
        verify(provider, times(1)).generateResponse("prompt", "gpt-4.1-mini", 10);
    }

    private static Stream<FailureCase> providerFailures() {
        return Stream.of(
                new FailureCase(ProviderFailureType.CONNECTION_FAILURE, true, null),
                new FailureCase(ProviderFailureType.CONNECTION_TIMEOUT, true, null),
                new FailureCase(ProviderFailureType.INVALID_REQUEST, true, 400),
                new FailureCase(ProviderFailureType.AUTHENTICATION, true, 401),
                new FailureCase(ProviderFailureType.AUTHENTICATION, true, 403),
                new FailureCase(ProviderFailureType.RATE_LIMIT, true, 429),
                new FailureCase(ProviderFailureType.SERVER_FAILURE, false, 500),
                new FailureCase(ProviderFailureType.RESPONSE_TIMEOUT, false, null),
                new FailureCase(ProviderFailureType.UNEXPECTED_RESPONSE, false, null));
    }

    private record FailureCase(ProviderFailureType type, boolean definite, Integer status) {
        RuntimeException exception() {
            return definite
                    ? new DefiniteProviderFailureException(type, status)
                    : new UncertainProviderOutcomeException(type, status, null);
        }
    }
}
