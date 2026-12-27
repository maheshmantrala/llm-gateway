package com.llmgateway.service;

import com.llmgateway.dto.LoginRequest;
import com.llmgateway.entity.User;
import com.llmgateway.exception.InvalidCredentialsException;
import com.llmgateway.repository.UserRepository;
import com.llmgateway.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class AuthServiceErrorTest {
    @Test
    void wrongPasswordReturnsGenericCredentialFailure() {
        UserRepository users = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        AuthService service = new AuthService(users, encoder, mock(JwtService.class));
        User user = new User();
        user.setPassword("hash");
        when(users.findByEmail("a@example.com")).thenReturn(Optional.of(user));
        when(encoder.matches("wrong", "hash")).thenReturn(false);
        LoginRequest request = new LoginRequest();
        request.setEmail("a@example.com");
        request.setPassword("wrong");

        assertThrows(InvalidCredentialsException.class, () -> service.login(request));
    }
}
