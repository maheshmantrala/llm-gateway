package com.llmgateway.exception;

public class UncertainProviderOutcomeException extends RuntimeException {
    private final ProviderFailureType failureType;
    private final Integer providerStatus;

    public UncertainProviderOutcomeException() {
        this(ProviderFailureType.UNEXPECTED_RESPONSE, null, null);
    }

    public UncertainProviderOutcomeException(Throwable cause) {
        this(ProviderFailureType.UNEXPECTED_RESPONSE, null, cause);
    }

    public UncertainProviderOutcomeException(ProviderFailureType failureType, Integer providerStatus, Throwable cause) {
        super(failureType.getSafeMessage(), cause);
        this.failureType = failureType;
        this.providerStatus = providerStatus;
    }

    public ProviderFailureType getFailureType() {
        return failureType;
    }

    public Integer getProviderStatus() {
        return providerStatus;
    }

    public org.springframework.http.HttpStatus getApiStatus() {
        return failureType.getApiStatus();
    }
}
