package com.medipos.backend.repository;

import com.medipos.backend.model.CustomerNotification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CustomerNotificationRepository extends JpaRepository<CustomerNotification, Long> {
    Page<CustomerNotification> findByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);
    long countByCustomerIdAndReadFalse(Long customerId);
    Optional<CustomerNotification> findByIdAndCustomerId(Long id, Long customerId);
}
