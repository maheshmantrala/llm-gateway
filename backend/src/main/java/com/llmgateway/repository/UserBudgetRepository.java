package com.llmgateway.repository;

import com.llmgateway.entity.UserBudget;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface UserBudgetRepository extends JpaRepository<UserBudget, Long> {

    Optional<UserBudget> findByUserId(Long userId);

    boolean existsByUserId(Long userId);

    @Transactional
    long deleteByUserId(Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from UserBudget b where b.userId = :userId")
    Optional<UserBudget> findByUserIdForUpdate(Long userId);
}
