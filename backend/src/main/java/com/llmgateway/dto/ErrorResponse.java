package com.llmgateway.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class ErrorResponse {

    private int status;
    private String message;
    private List<String> errors;
}