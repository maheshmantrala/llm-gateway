package com.llmgateway.exception;

import org.springframework.http.HttpStatus;

public enum ProviderFailureType {
    CONNECTION_FAILURE(HttpStatus.SERVICE_UNAVAILABLE, "Unable to connect to the LLM provider."),
    CONNECTION_TIMEOUT(HttpStatus.SERVICE_UNAVAILABLE, "Timed out while connecting to the LLM provider."),
    INVALID_REQUEST(HttpStatus.BAD_REQUEST, "The LLM provider rejected the request as invalid."),
    AUTHENTICATION(HttpStatus.BAD_GATEWAY, "The LLM provider authentication or permissions are not configured correctly."),
    RATE_LIMIT(HttpStatus.TOO_MANY_REQUESTS, "The LLM provider rate limit or quota was exceeded. Try again later."),
    SERVER_FAILURE(HttpStatus.BAD_GATEWAY, "The LLM provider reported a server failure; request outcome may be uncertain."),
    RESPONSE_TIMEOUT(HttpStatus.GATEWAY_TIMEOUT, "The LLM provider response timed out; request outcome may be uncertain."),
    UNEXPECTED_RESPONSE(HttpStatus.BAD_GATEWAY, "The LLM provider returned an unexpected response; request outcome may be uncertain."),
    PROVIDER_REJECTED(HttpStatus.BAD_GATEWAY, "The LLM provider rejected the request.");

    private final HttpStatus apiStatus;
    private final String safeMessage;

    ProviderFailureType(HttpStatus apiStatus, String safeMessage) {
        this.apiStatus = apiStatus;
        this.safeMessage = safeMessage;
    }

    public HttpStatus getApiStatus() {
        return apiStatus;
    }

    public String getSafeMessage() {
        return safeMessage;
    }
}
