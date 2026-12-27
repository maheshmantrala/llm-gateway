package com.llmgateway.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class RequiredSecretsConfigurationTest {

    private static final List<String> SECRET_NAMES = List.of(
            "DB_PASSWORD", "JWT_SECRET", "OPENAI_API_KEY", "MAIL_USERNAME", "MAIL_APP_PASSWORD");

    @Test
    void startsWhenAllRequiredSecretsArePresent() {
        contextWithMissing(null).run(context -> assertNull(context.getStartupFailure()));
    }

    @ParameterizedTest
    @ValueSource(strings = {"DB_PASSWORD", "JWT_SECRET", "OPENAI_API_KEY", "MAIL_USERNAME", "MAIL_APP_PASSWORD"})
    void failsClearlyWhenRequiredSecretIsBlank(String missingName) {
        contextWithMissing(missingName).run(context -> {
            Throwable failure = context.getStartupFailure();
            assertNotNull(failure);
            assertTrue(causeText(failure).contains(missingName + " must be configured in the environment"));
        });
    }

    private ApplicationContextRunner contextWithMissing(String missingName) {
        List<String> properties = new ArrayList<>();
        for (String name : SECRET_NAMES) {
            properties.add(name + "=" + (name.equals(missingName) ? "" : "test-only-placeholder"));
        }
        return new ApplicationContextRunner()
                .withUserConfiguration(RequiredSecretsConfiguration.class)
                .withPropertyValues(properties.toArray(String[]::new));
    }

    private String causeText(Throwable failure) {
        StringBuilder text = new StringBuilder();
        for (Throwable cause = failure; cause != null; cause = cause.getCause()) {
            text.append(cause.getMessage()).append('\n');
        }
        return text.toString();
    }
}
