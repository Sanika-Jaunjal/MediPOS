package com.medipos.backend.repository;

import com.medipos.backend.model.CustomerOrder;
import com.medipos.backend.model.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {
    Page<CustomerOrder> findByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);
    Optional<CustomerOrder> findByIdAndCustomerId(Long id, Long customerId);
    Optional<CustomerOrder> findByOrderNumberIgnoreCase(String orderNumber);
    Optional<CustomerOrder> findByIdempotencyKey(String idempotencyKey);
    Page<CustomerOrder> findByPharmacyIdOrderByCreatedAtDesc(Long pharmacyId, Pageable pageable);
    Page<CustomerOrder> findByPharmacyIdAndStatusOrderByCreatedAtDesc(Long pharmacyId, OrderStatus status, Pageable pageable);
    Optional<CustomerOrder> findByPrescriptionId(Long prescriptionId);
    long countByPharmacyId(Long pharmacyId);
}
