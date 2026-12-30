package com.medipos.backend.repository;

import com.medipos.backend.model.Batch;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BatchRepository extends JpaRepository<Batch, Long> {
    List<Batch> findByMedicineId(Long medicineId);
    List<Batch> findByMedicineIdOrderByExpiryDateAsc(Long medicineId);
    Optional<Batch> findByMedicineIdAndBatchNumberIgnoreCase(Long medicineId, String batchNumber);
    List<Batch> findByPharmacyIdIsNull();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Batch b WHERE b.medicine.id = :medicineId ORDER BY b.expiryDate ASC")
    List<Batch> findByMedicineIdOrderByExpiryDateAscForUpdate(@Param("medicineId") Long medicineId);
}
