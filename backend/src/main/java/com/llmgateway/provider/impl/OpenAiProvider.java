package com.llmgateway.provider.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.llmgateway.dto.LlmProviderResponse;
import com.llmgateway.dto.LlmUsage;
import com.llmgateway.exception.DefiniteProviderFailureException;
import com.llmgateway.exception.ProviderFailureType;
import com.llmgateway.exception.UncertainProviderOutcomeException;
import com.llmgateway.provider.LlmProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.net.ConnectException;
import java.net.NoRouteToHostException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;

@Component
@Primary
public class OpenAiProvider implements LlmProvider {

    private static final Logger log = LoggerFactory.getLogger(OpenAiProvider.class);
    private static final String PROVIDER_NAME = "OpenAI";

    private final RestClient restClient;
    private final String defaultModel;

    @Autowired
    public OpenAiProvider(
            RestClient.Builder builder,
            @Value("${openai.api.key}") String apiKey,
            @Value("${openai.api.url}") String apiUrl,
            @Value("${openai.model}") String defaultModel,
            @Value("${openai.connect-timeout}") Duration connectTimeout,
            @Value("${openai.response-timeout}") Duration responseTimeout) {
        this(createTimedClient(builder, apiKey, apiUrl, connectTimeout, responseTimeout), defaultModel);
    }

    OpenAiProvider(RestClient restClient, String defaultModel) {
        this.restClient = restClient;
        this.defaultModel = defaultModel;
    }

    private static RestClient createTimedClient(
            RestClient.Builder builder,
            String apiKey,
            String apiUrl,
            Duration connectTimeout,
            Duration responseTimeout) {
        if (connectTimeout == null || connectTimeout.isZero() || connectTimeout.isNegative()
                || responseTimeout == null || responseTimeout.isZero() || responseTimeout.isNegative()) {
            throw new IllegalStateException("OpenAI connection and response timeouts must be greater than zero");
        }

        java.net.http.HttpClient httpClient = java.net.http.HttpClient.newBuilder()
                .connectTimeout(connectTimeout)
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(responseTimeout);

        return builder.clone()
                .baseUrl(apiUrl)
                .requestFactory(requestFactory)
                .defaultHeader("Authorization", "Bearer " + apiKey)
                .build();
    }

    @Override
    public LlmProviderResponse generateResponse(String prompt, String model, Integer maxTokens) {
        String selectedModel = (model == null || model.isBlank()) ? defaultModel : model;
        UUID requestId = UUID.randomUUID();

        if (prompt == null || maxTokens == null) {
            logFailure(requestId, selectedModel, ProviderFailureType.INVALID_REQUEST, 400, null);
            throw new DefiniteProviderFailureException(ProviderFailureType.INVALID_REQUEST, 400);
        }

        try {
            JsonNode apiResponse = restClient.post()
                    .uri("/chat/completions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "model", selectedModel,
                            "messages", new Object[]{Map.of("role", "user", "content", prompt)},
                            "max_tokens", maxTokens))
                    .retrieve()
                    .body(JsonNode.class);
            return parseResponse(apiResponse, selectedModel);
        } catch (RestClientResponseException ex) {
            int status = ex.getStatusCode().value();
            String upstreamRequestId = requestIdHeader(ex);
            if (status == 408) {
                failUncertain(requestId, selectedModel, ProviderFailureType.RESPONSE_TIMEOUT, status, upstreamRequestId, ex);
            }
            if (status == 400) {
                failDefinite(requestId, selectedModel, ProviderFailureType.INVALID_REQUEST, status, upstreamRequestId);
            }
            if (status == 401 || status == 403) {
                failDefinite(requestId, selectedModel, ProviderFailureType.AUTHENTICATION, status, upstreamRequestId);
            }
            if (status == 429) {
                failDefinite(requestId, selectedModel, ProviderFailureType.RATE_LIMIT, status, upstreamRequestId);
            }
            if (ex.getStatusCode().is5xxServerError()) {
                failUncertain(requestId, selectedModel, ProviderFailureType.SERVER_FAILURE, status, upstreamRequestId, ex);
            }
            if (ex.getStatusCode().is4xxClientError()) {
                failDefinite(requestId, selectedModel, ProviderFailureType.INVALID_REQUEST, status, upstreamRequestId);
            }
            failUncertain(requestId, selectedModel, ProviderFailureType.UNEXPECTED_RESPONSE, status, upstreamRequestId, ex);
        } catch (RestClientException ex) {
            ProviderFailureType failureType = classifyTransportFailure(ex);
            if (failureType == ProviderFailureType.CONNECTION_FAILURE
                    || failureType == ProviderFailureType.CONNECTION_TIMEOUT) {
                failDefinite(requestId, selectedModel, failureType, null, null);
            }
            failUncertain(requestId, selectedModel, failureType, null, null, ex);
        } catch (RuntimeException ex) {
            failUncertain(requestId, selectedModel, ProviderFailureType.UNEXPECTED_RESPONSE, null, null, ex);
        }
        throw new IllegalStateException("Unreachable provider failure handling");
    }

    private LlmProviderResponse parseResponse(JsonNode apiResponse, String selectedModel) {
        JsonNode choices = apiResponse == null ? null : apiResponse.path("choices");
        JsonNode content = choices == null || !choices.isArray() || choices.isEmpty()
                ? null : choices.path(0).path("message").path("content");
        JsonNode usageNode = apiResponse == null ? null : apiResponse.path("usage");

        if (content == null || !content.isTextual()
                || usageNode == null
                || !validTokenCount(usageNode.path("prompt_tokens"))
                || !validTokenCount(usageNode.path("completion_tokens"))
                || !validTokenCount(usageNode.path("total_tokens"))) {
            throw new IllegalArgumentException("Provider response did not match the expected completion schema");
        }

        JsonNode responseModel = apiResponse.path("model");
        LlmUsage usage = new LlmUsage();
        usage.setPromptTokens(usageNode.path("prompt_tokens").asInt());
        usage.setCompletionTokens(usageNode.path("completion_tokens").asInt());
        usage.setTotalTokens(usageNode.path("total_tokens").asInt());

        LlmProviderResponse result = new LlmProviderResponse();
        result.setModel(responseModel.isTextual() && !responseModel.asText().isBlank()
                ? responseModel.asText() : selectedModel);
        result.setContent(content.asText());
        result.setUsage(usage);
        return result;
    }

    private boolean validTokenCount(JsonNode value) {
        return value != null && value.isIntegralNumber() && value.canConvertToInt() && value.asInt() >= 0;
    }

    private ProviderFailureType classifyTransportFailure(Throwable failure) {
        if (hasCause(failure, HttpConnectTimeoutException.class)) return ProviderFailureType.CONNECTION_TIMEOUT;
        if (hasCause(failure, ConnectException.class)
                || hasCause(failure, UnknownHostException.class)
                || hasCause(failure, NoRouteToHostException.class)) {
            return ProviderFailureType.CONNECTION_FAILURE;
        }
        if (hasCause(failure, SocketTimeoutException.class)
                || hasCause(failure, HttpTimeoutException.class)) {
            return ProviderFailureType.RESPONSE_TIMEOUT;
        }
        return ProviderFailureType.UNEXPECTED_RESPONSE;
    }

    private boolean hasCause(Throwable failure, Class<? extends Throwable> type) {
        for (Throwable cause = failure; cause != null; cause = cause.getCause()) {
            if (type.isInstance(cause)) return true;
        }
        return false;
    }

    private String requestIdHeader(RestClientResponseException ex) {
        String id = ex.getResponseHeaders() == null ? null : ex.getResponseHeaders().getFirst("x-request-id");
        return id != null && id.matches("[A-Za-z0-9._-]{1,128}") ? id : null;
    }

    private void logFailure(UUID requestId, String model, ProviderFailureType type,
                            Integer status, String upstreamRequestId) {
        log.warn("LLM provider failure provider={} model={} failureType={} httpStatus={} requestId={} upstreamRequestId={}",
                PROVIDER_NAME, safeModel(model), type, status, requestId, upstreamRequestId);
    }

    private String safeModel(String model) {
        if (model == null || model.isBlank()) return "unknown";
        String sanitized = model.replaceAll("[^A-Za-z0-9._:-]", "_");
        return sanitized.length() <= 128 ? sanitized : sanitized.substring(0, 128);
    }

    private void failDefinite(UUID requestId, String model, ProviderFailureType type,
                              Integer status, String upstreamRequestId) {
        logFailure(requestId, model, type, status, upstreamRequestId);
        throw new DefiniteProviderFailureException(type, status);
    }

    private void failUncertain(UUID requestId, String model, ProviderFailureType type,
                               Integer status, String upstreamRequestId, Throwable cause) {
        logFailure(requestId, model, type, status, upstreamRequestId);
        throw new UncertainProviderOutcomeException(type, status, cause);
    }
}
