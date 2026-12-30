package com.medipos.backend.repository;

import com.medipos.backend.model.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {
    List<PurchaseOrder> findAllByOrderByCreatedAtDesc();
    List<PurchaseOrder> findByPharmacyIdOrderByCreatedAtDesc(Long pharmacyId);
    long countByPharmacyId(Long pharmacyId);
    List<PurchaseOrder> findByPharmacyIdIsNull();
}
