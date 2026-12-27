package com.llmgateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class RequiredSecretsConfiguration {

    public RequiredSecretsConfiguration(
            @Value("${DB_PASSWORD}") String databasePassword,
            @Value("${JWT_SECRET}") String jwtSecret,
            @Value("${OPENAI_API_KEY}") String openAiApiKey,
            @Value("${MAIL_USERNAME}") String mailUsername,
            @Value("${MAIL_APP_PASSWORD}") String mailAppPassword) {
        requireConfigured("DB_PASSWORD", databasePassword);
        requireConfigured("JWT_SECRET", jwtSecret);
        requireConfigured("OPENAI_API_KEY", openAiApiKey);
        requireConfigured("MAIL_USERNAME", mailUsername);
        requireConfigured("MAIL_APP_PASSWORD", mailAppPassword);
    }

    private static void requireConfigured(String name, String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(name + " must be configured in the environment");
        }
    }
}
