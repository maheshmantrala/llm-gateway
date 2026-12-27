package com.llmgateway.exception;

public class DefiniteProviderFailureException extends RuntimeException {
    private final ProviderFailureType failureType;
    private final Integer providerStatus;

    public DefiniteProviderFailureException() {
        this(ProviderFailureType.PROVIDER_REJECTED, null);
    }

    public DefiniteProviderFailureException(ProviderFailureType failureType, Integer providerStatus) {
        super(failureType.getSafeMessage());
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
