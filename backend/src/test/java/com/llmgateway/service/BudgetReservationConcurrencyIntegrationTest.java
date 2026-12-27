package com.llmgateway.service;

import com.llmgateway.entity.UserBudget;
import com.llmgateway.exception.BudgetExceededException;
import com.llmgateway.repository.BudgetReservationRepository;
import com.llmgateway.repository.UserBudgetRepository;
import com.llmgateway.repository.LlmUsageRepository;
import com.llmgateway.entity.LlmUsageEntity;
import com.llmgateway.entity.BudgetReservationStatus;
import com.llmgateway.dto.BudgetResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest(properties = {
        "JWT_SECRET=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "OPENAI_API_KEY=test-only-openai-key",
        "MAIL_USERNAME=test@example.invalid",
        "MAIL_APP_PASSWORD=test-only-mail-password"
})
@EnabledIfEnvironmentVariable(named = "DB_PASSWORD", matches = ".+")
class BudgetReservationConcurrencyIntegrationTest {

    @Autowired private BudgetReservationService reservationService;
    @Autowired private UserBudgetRepository budgetRepository;
    @Autowired private BudgetReservationRepository reservationRepository;
    @Autowired private LlmUsageRepository usageRepository;
    @Autowired private UserBudgetService userBudgetService;

    @Test
    void simultaneousReservationsCannotAllocateTheSameRemainingBudget() throws Exception {
        long userId = 100_000_000_000L + Math.floorMod(System.nanoTime(), 1_000_000_000L);
        UserBudget budget = new UserBudget();
        budget.setUserId(userId);
        budget.setMonthlyLimit(new BigDecimal("0.000100000000"));
        budget.setCurrency("USD");
        budgetRepository.saveAndFlush(budget);

        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger allocated = new AtomicInteger();
        try {
            Future<?> first = executor.submit(() -> attempt(userId, ready, start, allocated));
            Future<?> second = executor.submit(() -> attempt(userId, ready, start, allocated));
            ready.await();
            start.countDown();
            first.get();
            second.get();
            assertEquals(1, allocated.get());
        } finally {
            executor.shutdownNow();
            reservationRepository.deleteByUserId(userId);
            budgetRepository.deleteByUserId(userId);
        }
    }

    @Test
    void settlementRecordsActualOverrunAndBlocksSubsequentReservation() {
        long userId = 200_000_000_000L + Math.floorMod(System.nanoTime(), 1_000_000_000L);
        UserBudget budget = new UserBudget();
        budget.setUserId(userId);
        budget.setMonthlyLimit(new BigDecimal("0.000100000000"));
        budget.setCurrency("USD");
        budgetRepository.saveAndFlush(budget);
        try {
            java.util.UUID id = reservationService.reserve(userId, new BigDecimal("0.000070000000"));
            LlmUsageEntity usage = new LlmUsageEntity();
            usage.setUserId(userId);
            usage.setModel("gpt-4.1-mini");
            usage.setProvider("OpenAI");
            usage.setPromptTokens(100);
            usage.setCompletionTokens(100);
            usage.setTotalTokens(200);
            usage.setEstimatedCost(new BigDecimal("0.000110000000"));
            reservationService.settle(id, usage, new BigDecimal("0.000110000000"));

            BudgetResponse report = userBudgetService.getBudget(userId);
            assertEquals(new BigDecimal("0.000110000000"), report.getUsedAmount());
            assertEquals(0, report.getRemainingAmount().compareTo(BigDecimal.ZERO));
            assertEquals(BudgetReservationStatus.SETTLED,
                    reservationRepository.findByReservationId(id).orElseThrow().getStatus());
            org.junit.jupiter.api.Assertions.assertThrows(BudgetExceededException.class,
                    () -> reservationService.reserve(userId, new BigDecimal("0.000000100000")));
        } finally {
            reservationRepository.deleteByUserId(userId);
            usageRepository.deleteByUserId(userId);
            budgetRepository.deleteByUserId(userId);
        }
    }

    private void attempt(long userId, CountDownLatch ready, CountDownLatch start, AtomicInteger allocated) {
        ready.countDown();
        try {
            start.await();
            reservationService.reserve(userId, new BigDecimal("0.000070000000"));
            allocated.incrementAndGet();
        } catch (BudgetExceededException expected) {
            // The second serialized reservation is expected to fail.
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(ex);
        }
    }
}
