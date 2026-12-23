package com.medipos.backend.repository;

import com.medipos.backend.model.Batch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BatchRepository extends JpaRepository<Batch, Long> {
    List<Batch> findByMedicineId(Long medicineId);
    List<Batch> findByMedicineIdOrderByExpiryDateAsc(Long medicineId);
    Optional<Batch> findByMedicineIdAndBatchNumberIgnoreCase(Long medicineId, String batchNumber);
}
