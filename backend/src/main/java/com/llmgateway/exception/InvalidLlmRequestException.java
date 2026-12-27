package com.llmgateway.exception;

public class InvalidLlmRequestException extends RuntimeException {
    public InvalidLlmRequestException(String message) {
        super(message);
    }
}
