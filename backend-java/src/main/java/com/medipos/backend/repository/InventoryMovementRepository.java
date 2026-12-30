package com.medipos.backend.repository;

import com.medipos.backend.model.InventoryMovement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InventoryMovementRepository extends JpaRepository<InventoryMovement, Long> {
    List<InventoryMovement> findByMedicineIdOrderByCreatedAtDesc(Long medicineId);
    List<InventoryMovement> findByPharmacyIdOrderByCreatedAtDesc(Long pharmacyId);
    List<InventoryMovement> findByPharmacyIdIsNull();
}
