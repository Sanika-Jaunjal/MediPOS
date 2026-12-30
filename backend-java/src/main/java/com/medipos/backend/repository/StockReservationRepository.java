package com.medipos.backend.repository;

import com.medipos.backend.model.StockReservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface StockReservationRepository extends JpaRepository<StockReservation, Long> {
    List<StockReservation> findByOrderId(Long orderId);

    @Query("SELECT COALESCE(SUM(r.quantity), 0) FROM StockReservation r WHERE r.medicine.id = :medicineId AND r.status = 'RESERVED'")
    int sumActiveReservedByMedicineId(@Param("medicineId") Long medicineId);
}
