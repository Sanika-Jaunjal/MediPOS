package com.medipos.backend.service;

import com.medipos.backend.dto.MedicineRequest;
import com.medipos.backend.dto.MedicineResponse;

import java.util.List;

public interface MedicineService {

    MedicineResponse createMedicine(MedicineRequest request);

    MedicineResponse createMedicineForPharmacy(MedicineRequest request, Long pharmacyId);

    List<MedicineResponse> getAllMedicines();

    MedicineResponse getMedicineById(Long id);

    MedicineResponse updateMedicine(Long id, MedicineRequest request);

    void deleteMedicine(Long id);

    List<MedicineResponse> searchMedicines(String query, String category, String schedule);
}
