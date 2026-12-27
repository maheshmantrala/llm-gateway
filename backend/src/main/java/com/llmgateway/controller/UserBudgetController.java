package com.llmgateway.controller;

import com.llmgateway.dto.BudgetRequest;
import com.llmgateway.dto.BudgetResponse;
import com.llmgateway.entity.User;
import com.llmgateway.service.UserBudgetService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/llm/budget")
@RequiredArgsConstructor
public class UserBudgetController {

    private final UserBudgetService userBudgetService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public BudgetResponse setBudget(
            @Valid @RequestBody BudgetRequest request) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        User user = (User) authentication.getPrincipal();

        return userBudgetService.setBudget(
                user.getId(), request
        );
    }

    @GetMapping
    public BudgetResponse getBudget() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        User user = (User) authentication.getPrincipal();

        return userBudgetService.getBudget(user.getId());
    }
}
