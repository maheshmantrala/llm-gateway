package com.llmgateway.service;

import com.llmgateway.exception.InvalidResetTokenException;
import com.llmgateway.repository.PasswordResetTokenRepository;
import com.llmgateway.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class PasswordResetServiceErrorTest {
    private PasswordResetService service(PasswordResetTokenRepository tokens) {
        return new PasswordResetService(mock(UserRepository.class), tokens,
                mock(EmailService.class), mock(PasswordEncoder.class));
    }

    @Test
    void invalidTokenIsRejected() {
        PasswordResetTokenRepository tokens = mock(PasswordResetTokenRepository.class);
        when(tokens.findByTokenHash(anyString())).thenReturn(Optional.empty());
        assertThrows(InvalidResetTokenException.class, () -> service(tokens).resetPassword("bad", "new-password"));
    }

    @Test
    void expiredTokenIsRejected() {
        PasswordResetTokenRepository tokens = mock(PasswordResetTokenRepository.class);
        com.llmgateway.entity.PasswordResetToken token = new com.llmgateway.entity.PasswordResetToken();
        token.setExpiresAt(java.time.LocalDateTime.now().minusMinutes(1));
        when(tokens.findByTokenHash(anyString())).thenReturn(Optional.of(token));
        assertThrows(InvalidResetTokenException.class, () -> service(tokens).resetPassword("expired", "new-password"));
    }

    @Test
    void usedTokenIsRejected() {
        PasswordResetTokenRepository tokens = mock(PasswordResetTokenRepository.class);
        com.llmgateway.entity.PasswordResetToken token = new com.llmgateway.entity.PasswordResetToken();
        token.setExpiresAt(java.time.LocalDateTime.now().plusMinutes(5));
        token.setUsedAt(java.time.LocalDateTime.now());
        when(tokens.findByTokenHash(anyString())).thenReturn(Optional.of(token));
        assertThrows(InvalidResetTokenException.class, () -> service(tokens).resetPassword("used", "new-password"));
    }
}
