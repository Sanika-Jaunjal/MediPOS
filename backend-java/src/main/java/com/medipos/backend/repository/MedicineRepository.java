package com.medipos.backend.repository;

import com.medipos.backend.model.Medicine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MedicineRepository extends JpaRepository<Medicine, Long> {

    Optional<Medicine> findByBarcode(String barcode);

    Optional<Medicine> findByNameIgnoreCase(String name);

    boolean existsByBarcode(String barcode);

    @Query("""
        SELECT m FROM Medicine m
        LEFT JOIN m.category c
        LEFT JOIN m.manufacturer mf
        WHERE (:q IS NULL OR :q = '' OR
               LOWER(m.name) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(m.genericName) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(m.batchNumber) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(COALESCE(m.barcode, '')) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(COALESCE(mf.name, '')) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:category IS NULL OR :category = '' OR LOWER(COALESCE(c.name, '')) = LOWER(:category))
          AND (:schedule IS NULL OR :schedule = '' OR LOWER(m.schedule) = LOWER(:schedule))
        ORDER BY m.updatedAt DESC
        """)
    List<Medicine> searchMedicines(
            @Param("q") String query,
            @Param("category") String category,
            @Param("schedule") String schedule
    );
}
