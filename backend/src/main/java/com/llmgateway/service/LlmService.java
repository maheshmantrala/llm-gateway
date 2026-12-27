
package com.llmgateway.service;

import com.llmgateway.config.ModelPricing;
import com.llmgateway.dto.LlmProviderResponse;
import com.llmgateway.dto.LlmRequest;
import com.llmgateway.dto.LlmResponse;
import com.llmgateway.entity.LlmUsageEntity;
import com.llmgateway.entity.User;
import com.llmgateway.exception.ModelPricingNotConfiguredException;
import com.llmgateway.exception.DefiniteProviderFailureException;
import com.llmgateway.exception.UncertainProviderOutcomeException;
import com.llmgateway.exception.InvalidLlmRequestException;
import com.llmgateway.provider.LlmProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.UUID;
import java.util.Map;

@Service
public class LlmService {

    private final LlmProvider llmProvider;
    private final CostCalculationService costCalculationService;
    private final Map<String, ModelPricing> modelPricingMap;
    private final BudgetReservationService budgetReservationService;

    public LlmService(
            LlmProvider llmProvider,
            CostCalculationService costCalculationService,
            Map<String, ModelPricing> modelPricingMap,
            BudgetReservationService budgetReservationService) {

        this.llmProvider = llmProvider;
        this.costCalculationService = costCalculationService;
        this.modelPricingMap = modelPricingMap;
        this.budgetReservationService = budgetReservationService;
    }

    public LlmResponse generateResponse(LlmRequest request) {

        // Get authenticated user
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        User user = (User) authentication.getPrincipal();

        Integer maxTokens = request.getMaxTokens();
        if (maxTokens == null || maxTokens < 1 || maxTokens > 1000) {
            throw new InvalidLlmRequestException("maxTokens must be between 1 and 1000");
        }

        // Get requested model pricing
        String requestedModel =
                (request.getModel() == null || request.getModel().isBlank())
                        ? "gpt-4.1-mini"
                        : request.getModel();

        ModelPricing pricing = modelPricingMap.get(requestedModel);

        if (pricing == null &&
                requestedModel.startsWith("gpt-4.1-mini-")) {
            pricing = modelPricingMap.get("gpt-4.1-mini");
        }

        if (pricing == null) {
            throw new ModelPricingNotConfiguredException(requestedModel);
        }

        // Estimate request cost
        int estimatedInputTokens =
                costCalculationService.estimateInputTokens(
                        request.getPrompt()
                );

        BigDecimal estimatedCost =
                costCalculationService.estimateRequestCost(
                        estimatedInputTokens,
                        maxTokens,
                        pricing
                );

        UUID reservationId = budgetReservationService.reserve(user.getId(), estimatedCost);

        LlmProviderResponse providerResponse;
        try {
            providerResponse = llmProvider.generateResponse(
                    request.getPrompt(), requestedModel, maxTokens);
        } catch (DefiniteProviderFailureException ex) {
            budgetReservationService.release(reservationId);
            throw ex;
        } catch (UncertainProviderOutcomeException ex) {
            budgetReservationService.markUnknown(reservationId);
            throw ex;
        } catch (RuntimeException ex) {
            // Unknown provider exceptions are treated as ambiguous to avoid freeing a possibly spent amount.
            budgetReservationService.markUnknown(reservationId);
            throw new UncertainProviderOutcomeException(ex);
        }

        if (providerResponse == null || providerResponse.getUsage() == null) {
            budgetReservationService.markUnknown(reservationId);
            throw new UncertainProviderOutcomeException();
        }

        // Get actual model pricing
        String actualModel = providerResponse.getModel();
        if (actualModel == null || actualModel.isBlank()) actualModel = requestedModel;

        pricing = modelPricingMap.get(actualModel);

        if (pricing == null &&
                actualModel.startsWith("gpt-4.1-mini-")) {
            pricing = modelPricingMap.get("gpt-4.1-mini");
        }

        if (pricing == null) {
            budgetReservationService.markUnknown(reservationId);
            throw new UncertainProviderOutcomeException(
                    new ModelPricingNotConfiguredException(actualModel));
        }

        // Calculate actual usage cost
        BigDecimal cost;
        try {
            cost = costCalculationService.calculateCost(providerResponse.getUsage(), pricing);
        } catch (RuntimeException ex) {
            budgetReservationService.markUnknown(reservationId);
            throw new UncertainProviderOutcomeException(ex);
        }

        LlmResponse response = new LlmResponse();
        response.setModel(actualModel);
        response.setResponse(providerResponse.getContent());
        response.setProvider("OpenAI");
        response.setUsage(providerResponse.getUsage());
        response.setEstimatedCost(cost.doubleValue());

        // Save usage against authenticated user
        LlmUsageEntity usageEntity = new LlmUsageEntity();

        usageEntity.setUserId(user.getId());
        usageEntity.setModel(actualModel);
        usageEntity.setProvider("OpenAI");
        usageEntity.setPromptTokens(
                providerResponse.getUsage().getPromptTokens()
        );
        usageEntity.setCompletionTokens(
                providerResponse.getUsage().getCompletionTokens()
        );
        usageEntity.setTotalTokens(
                providerResponse.getUsage().getTotalTokens()
        );
        usageEntity.setEstimatedCost(cost);

        try {
            budgetReservationService.settle(reservationId, usageEntity, cost);
        } catch (RuntimeException ex) {
            // A successful provider call cannot be undone; keep the existing reservation held.
            try {
                budgetReservationService.markUnknown(reservationId);
            } catch (RuntimeException markUnknownFailure) {
                ex.addSuppressed(markUnknownFailure);
            }
            throw new UncertainProviderOutcomeException(ex);
        }

        return response;
    }
}
