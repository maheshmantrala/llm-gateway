package com.llmgateway;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "JWT_SECRET=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "OPENAI_API_KEY=test-only-openai-key",
        "MAIL_USERNAME=test@example.invalid",
        "MAIL_APP_PASSWORD=test-only-mail-password"
})
@EnabledIfEnvironmentVariable(named = "DB_PASSWORD", matches = ".+")
class LlmGatewayApplicationTests {

	@Test
	void contextLoads() {
	}

}
