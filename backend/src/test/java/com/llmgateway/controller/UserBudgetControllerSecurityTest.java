package com.llmgateway.controller;

import com.llmgateway.dto.BudgetResponse;
import com.llmgateway.entity.User;
import com.llmgateway.repository.UserRepository;
import com.llmgateway.security.JwtService;
import com.llmgateway.service.UserBudgetService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.llmgateway.config.SecurityConfig;

@WebMvcTest(controllers = UserBudgetController.class,
        properties = "app.cors.allowed-origins=http://localhost:5173")
@Import(SecurityConfig.class)
class UserBudgetControllerSecurityTest {

    private static final String BUDGET_URL = "/api/v1/llm/budget";

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private UserBudgetService userBudgetService;

    @MockBean
    private JwtService jwtService;

    @MockBean
    private UserRepository userRepository;

    @BeforeEach
    void setUp() {
        when(jwtService.extractEmail("valid-token")).thenReturn("user@example.com");
        when(jwtService.extractEmail("admin-token")).thenReturn("admin@example.com");
        when(userRepository.findByEmail("user@example.com"))
                .thenReturn(Optional.of(user(10L, "user@example.com", "USER")));
        when(userRepository.findByEmail("admin@example.com"))
                .thenReturn(Optional.of(user(20L, "admin@example.com", "ADMIN")));
    }

    @Test
    void unauthenticatedUserCannotCreateOrUpdateBudget() throws Exception {
        mockMvc.perform(post(BUDGET_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"monthlyLimit\":25.00}"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(userBudgetService);
    }

    @Test
    void regularUserCannotCreateOrUpdateBudget() throws Exception {
        mockMvc.perform(post(BUDGET_URL)
                        .header("Authorization", "Bearer valid-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"monthlyLimit\":25.00}"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(userBudgetService);
    }

    @Test
    void adminCanCreateOrUpdateBudget() throws Exception {
        when(userBudgetService.setBudget(eq(20L), any())).thenReturn(budget(20L, "25.00"));

        mockMvc.perform(post(BUDGET_URL)
                        .header("Authorization", "Bearer admin-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"monthlyLimit\":25.00}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(20));

        verify(userBudgetService).setBudget(eq(20L), any());
    }

    @Test
    void regularUserCanViewOnlyTheirOwnBudget() throws Exception {
        when(userBudgetService.getBudget(10L)).thenReturn(budget(10L, "25.00"));

        mockMvc.perform(get(BUDGET_URL)
                        .header("Authorization", "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(10));

        // A caller-supplied ID is ignored; this endpoint always scopes to the authenticated principal.
        mockMvc.perform(get(BUDGET_URL)
                        .queryParam("userId", "20")
                        .header("Authorization", "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(10));

        verify(userBudgetService, times(2)).getBudget(10L);
        verify(userBudgetService, never()).getBudget(20L);
    }

    @Test
    void allowsConfiguredFrontendOriginAndBearerAuthorizationHeader() throws Exception {
        when(userBudgetService.getBudget(10L)).thenReturn(budget(10L, "25.00"));

        mockMvc.perform(get(BUDGET_URL)
                        .header("Origin", "http://localhost:5173")
                        .header("Authorization", "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(header().doesNotExist("Access-Control-Allow-Credentials"));
    }

    @Test
    void rejectsUnapprovedOrigin() throws Exception {
        mockMvc.perform(get(BUDGET_URL)
                        .header("Origin", "http://localhost:5174")
                        .header("Authorization", "Bearer valid-token"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));

        verifyNoInteractions(userBudgetService);
    }

    @Test
    void handlesAllowedOptionsPreflightBeforeJwtAuthentication() throws Exception {
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .options(BUDGET_URL)
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "authorization,content-type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(header().string("Access-Control-Allow-Methods", org.hamcrest.Matchers.containsString("POST")))
                .andExpect(result -> {
                    String allowed = result.getResponse().getHeader("Access-Control-Allow-Headers");
                    org.junit.jupiter.api.Assertions.assertNotNull(allowed);
                    org.junit.jupiter.api.Assertions.assertTrue(allowed.toLowerCase().contains("authorization"));
                    org.junit.jupiter.api.Assertions.assertTrue(allowed.toLowerCase().contains("content-type"));
                });

        verifyNoInteractions(userBudgetService);
        verifyNoInteractions(jwtService);
    }

    private static User user(Long id, String email, String role) {
        User user = new User();
        user.setId(id);
        user.setEmail(email);
        user.setName(role);
        user.setPassword("unused-test-hash");
        user.setRole(role);
        return user;
    }

    private static BudgetResponse budget(Long userId, String limit) {
        return new BudgetResponse(userId, new BigDecimal(limit), BigDecimal.ZERO,
                new BigDecimal(limit), "USD");
    }
}
