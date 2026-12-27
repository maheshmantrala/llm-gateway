
package com.llmgateway.repository;

import com.llmgateway.entity.LlmUsageEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.springframework.transaction.annotation.Transactional;

@Repository
public interface LlmUsageRepository
        extends JpaRepository<LlmUsageEntity, Long> {
    List<LlmUsageEntity> findByUserIdOrderByCreatedAtDesc(Long userId);

    @org.springframework.data.jpa.repository.Query(
            "select coalesce(sum(u.estimatedCost), 0) from LlmUsageEntity u " +
                    "where u.userId = :userId and u.createdAt >= :start and u.createdAt < :end")
    BigDecimal sumCostForPeriod(Long userId, LocalDateTime start, LocalDateTime end);

    @Transactional
    long deleteByUserId(Long userId);
}
