package com.llmgateway.provider.impl;

import com.llmgateway.exception.DefiniteProviderFailureException;
import com.llmgateway.exception.ProviderFailureType;
import com.llmgateway.exception.UncertainProviderOutcomeException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.net.http.HttpConnectTimeoutException;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.ExpectedCount.once;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class OpenAiProviderTest {

    private static final String URL = "https://provider.test/v1/chat/completions";

    @Test
    void parsesSuccessfulCompletionAndUsage() {
        TestClient client = client();
        client.server.expect(once(), requestTo(URL)).andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess("""
                        {"model":"gpt-4.1-mini","choices":[{"message":{"content":"safe answer"}}],
                         "usage":{"prompt_tokens":4,"completion_tokens":3,"total_tokens":7}}
                        """, MediaType.APPLICATION_JSON));

        var result = client.provider.generateResponse("test prompt", "gpt-4.1-mini", 20);

        assertEquals("safe answer", result.getContent());
        assertEquals(4, result.getUsage().getPromptTokens());
        assertEquals(7, result.getUsage().getTotalTokens());
        client.server.verify();
    }

    @Test
    void definiteConnectionFailureReleasesReservationCategory() {
        assertDefiniteTransportFailure(new ConnectException("connection refused"),
                ProviderFailureType.CONNECTION_FAILURE);
    }

    @Test
    void connectionTimeoutIsDefiniteAndReleasesReservationCategory() {
        assertDefiniteTransportFailure(new HttpConnectTimeoutException("connection timeout"),
                ProviderFailureType.CONNECTION_TIMEOUT);
    }

    @Test
    void responseTimeoutIsUncertainAndKeepsReservationPending() {
        TestClient client = client();
        client.server.expect(once(), requestTo(URL)).andRespond(withException(
                new IOException("timeout", new SocketTimeoutException("read timeout"))));

        UncertainProviderOutcomeException failure = assertThrows(UncertainProviderOutcomeException.class,
                () -> client.provider.generateResponse("test prompt", "gpt-4.1-mini", 20));

        assertEquals(ProviderFailureType.RESPONSE_TIMEOUT, failure.getFailureType());
        client.server.verify();
    }

    @Test
    void http400IsDefiniteInvalidRequest() {
        assertDefiniteHttpFailure(HttpStatus.BAD_REQUEST, ProviderFailureType.INVALID_REQUEST);
    }

    @Test
    void http401And403AreDefiniteProviderAuthenticationFailures() {
        assertDefiniteHttpFailure(HttpStatus.UNAUTHORIZED, ProviderFailureType.AUTHENTICATION);
        assertDefiniteHttpFailure(HttpStatus.FORBIDDEN, ProviderFailureType.AUTHENTICATION);
    }

    @Test
    void http429IsDefiniteRateLimitFailure() {
        assertDefiniteHttpFailure(HttpStatus.TOO_MANY_REQUESTS, ProviderFailureType.RATE_LIMIT);
    }

    @Test
    void http5xxIsUncertainAndKeepsReservationPending() {
        TestClient client = client();
        client.server.expect(once(), requestTo(URL)).andRespond(withStatus(HttpStatus.BAD_GATEWAY)
                .contentType(MediaType.APPLICATION_JSON).body("sensitive provider body"));

        UncertainProviderOutcomeException failure = assertThrows(UncertainProviderOutcomeException.class,
                () -> client.provider.generateResponse("test prompt", "gpt-4.1-mini", 20));

        assertEquals(ProviderFailureType.SERVER_FAILURE, failure.getFailureType());
        assertFalse(failure.getMessage().contains("sensitive provider body"));
        client.server.verify();
    }

    @Test
    void unexpectedResponseIsUncertainAndDoesNotRetry() {
        TestClient client = client();
        client.server.expect(once(), requestTo(URL)).andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess("{\"choices\":[]}", MediaType.APPLICATION_JSON));

        UncertainProviderOutcomeException failure = assertThrows(UncertainProviderOutcomeException.class,
                () -> client.provider.generateResponse("test prompt", "gpt-4.1-mini", 20));

        assertEquals(ProviderFailureType.UNEXPECTED_RESPONSE, failure.getFailureType());
        client.server.verify();
    }

    private void assertDefiniteTransportFailure(Throwable cause, ProviderFailureType expectedType) {
        TestClient client = client();
        client.server.expect(once(), requestTo(URL)).andRespond(withException(new IOException("transport", cause)));

        DefiniteProviderFailureException failure = assertThrows(DefiniteProviderFailureException.class,
                () -> client.provider.generateResponse("test prompt", "gpt-4.1-mini", 20));

        assertEquals(expectedType, failure.getFailureType());
        client.server.verify();
    }

    private void assertDefiniteHttpFailure(HttpStatus status, ProviderFailureType expectedType) {
        TestClient client = client();
        client.server.expect(once(), requestTo(URL)).andRespond(withStatus(status)
                .contentType(MediaType.APPLICATION_JSON).body("sensitive provider body"));

        DefiniteProviderFailureException failure = assertThrows(DefiniteProviderFailureException.class,
                () -> client.provider.generateResponse("test prompt", "gpt-4.1-mini", 20));

        assertEquals(expectedType, failure.getFailureType());
        assertEquals(status.value(), failure.getProviderStatus());
        assertFalse(failure.getMessage().contains("sensitive provider body"));
        client.server.verify();
    }

    private TestClient client() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        RestClient restClient = builder.baseUrl("https://provider.test/v1").build();
        return new TestClient(new OpenAiProvider(restClient, "gpt-4.1-mini"), server);
    }

    private record TestClient(OpenAiProvider provider, MockRestServiceServer server) { }
}
