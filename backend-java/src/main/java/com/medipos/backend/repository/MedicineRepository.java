package com.medipos.backend.repository;

import com.medipos.backend.model.Medicine;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MedicineRepository extends JpaRepository<Medicine, Long> {

    Optional<Medicine> findByBarcode(String barcode);

    Optional<Medicine> findByNameIgnoreCase(String name);

    boolean existsByBarcode(String barcode);

    Optional<Medicine> findByPharmacyIdAndBarcode(Long pharmacyId, String barcode);

    Optional<Medicine> findByPharmacyIdAndNameIgnoreCase(Long pharmacyId, String name);

    boolean existsByPharmacyIdAndBarcode(Long pharmacyId, String barcode);

    List<Medicine> findByPharmacyIdOrderByUpdatedAtDesc(Long pharmacyId);

    List<Medicine> findByPharmacyIdIsNull();

    Optional<Medicine> findByIdAndPharmacyId(Long id, Long pharmacyId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM Medicine m WHERE m.id = :id")
    Optional<Medicine> findByIdForUpdate(@Param("id") Long id);

    @Query("""
        SELECT m FROM Medicine m
        LEFT JOIN m.category c
        LEFT JOIN m.manufacturer mf
        WHERE (:pharmacyId IS NULL OR m.pharmacy.id = :pharmacyId)
          AND (:q IS NULL OR :q = '' OR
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
            @Param("pharmacyId") Long pharmacyId,
            @Param("q") String query,
            @Param("category") String category,
            @Param("schedule") String schedule
    );

    @Query("""
        SELECT m FROM Medicine m
        JOIN m.pharmacy p
        LEFT JOIN m.category c
        LEFT JOIN m.manufacturer mf
        WHERE p.active = true
          AND p.onlineAvailable = true
          AND p.licenseVerificationStatus = com.medipos.backend.model.LicenseVerificationStatus.VERIFIED
          AND (:pharmacyId IS NULL OR p.id = :pharmacyId)
          AND (:q IS NULL OR :q = '' OR
               LOWER(m.name) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(m.genericName) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(COALESCE(c.name, '')) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(COALESCE(mf.name, '')) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:category IS NULL OR :category = '' OR LOWER(COALESCE(c.name, '')) = LOWER(:category))
          AND (:schedule IS NULL OR :schedule = '' OR LOWER(m.schedule) = LOWER(:schedule))
        """)
    Page<Medicine> searchPublicMedicines(
            @Param("pharmacyId") Long pharmacyId,
            @Param("q") String query,
            @Param("category") String category,
            @Param("schedule") String schedule,
            Pageable pageable
    );

    @Query("""
        SELECT m FROM Medicine m
        JOIN m.pharmacy p
        LEFT JOIN m.category c
        LEFT JOIN m.manufacturer mf
        WHERE p.active = true
          AND p.onlineAvailable = true
          AND p.licenseVerificationStatus = com.medipos.backend.model.LicenseVerificationStatus.VERIFIED
          AND (:pharmacyId IS NULL OR p.id = :pharmacyId)
          AND (:q IS NULL OR :q = '' OR
               LOWER(m.name) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(m.genericName) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(COALESCE(c.name, '')) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(COALESCE(mf.name, '')) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:category IS NULL OR :category = '' OR LOWER(COALESCE(c.name, '')) = LOWER(:category))
          AND (:schedule IS NULL OR :schedule = '' OR LOWER(m.schedule) = LOWER(:schedule))
        ORDER BY m.name ASC
        """)
    List<Medicine> findPublicMedicines(
            @Param("pharmacyId") Long pharmacyId,
            @Param("q") String query,
            @Param("category") String category,
            @Param("schedule") String schedule
    );
}
