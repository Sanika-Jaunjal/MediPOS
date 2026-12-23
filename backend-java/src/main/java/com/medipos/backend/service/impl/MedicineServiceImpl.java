package com.medipos.backend.service.impl;

import com.medipos.backend.dto.MedicineRequest;
import com.medipos.backend.dto.MedicineResponse;
import com.medipos.backend.exception.DuplicateResourceException;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.*;
import com.medipos.backend.repository.*;
import com.medipos.backend.service.MedicineService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class MedicineServiceImpl implements MedicineService {

    private final MedicineRepository medicineRepository;
    private final CategoryRepository categoryRepository;
    private final ManufacturerRepository manufacturerRepository;
    private final SupplierRepository supplierRepository;
    private final BatchRepository batchRepository;
    private final InventoryMovementRepository movementRepository;

    public MedicineServiceImpl(
            MedicineRepository medicineRepository,
            CategoryRepository categoryRepository,
            ManufacturerRepository manufacturerRepository,
            SupplierRepository supplierRepository,
            BatchRepository batchRepository,
            InventoryMovementRepository movementRepository) {
        this.medicineRepository = medicineRepository;
        this.categoryRepository = categoryRepository;
        this.manufacturerRepository = manufacturerRepository;
        this.supplierRepository = supplierRepository;
        this.batchRepository = batchRepository;
        this.movementRepository = movementRepository;
    }

    @Override
    @Transactional
    public MedicineResponse createMedicine(MedicineRequest request) {
        if (request.getStock() != null && request.getStock() < 0) {
            throw new IllegalArgumentException("Stock cannot be negative");
        }
        if (request.getBarcode() != null && !request.getBarcode().isBlank()
                && medicineRepository.existsByBarcode(request.getBarcode().trim())) {
            throw new DuplicateResourceException(
                    "Medicine with barcode '" + request.getBarcode() + "' already exists");
        }
        if (medicineRepository.findByNameIgnoreCase(request.getName().trim()).isPresent()) {
            throw new DuplicateResourceException(
                    "Medicine '" + request.getName().trim() + "' already exists");
        }

        Medicine medicine = new Medicine();
        applyRequestToEntity(request, medicine);
        Medicine saved = medicineRepository.save(medicine);

        Batch batch = new Batch();
        batch.setMedicine(saved);
        batch.setSupplier(saved.getSupplier());
        batch.setBatchNumber(saved.getBatchNumber());
        batch.setExpiryDate(saved.getExpiryDate());
        batch.setQuantity(saved.getStock());
        batch.setPurchasePrice(saved.getPurchasePrice());
        batch.setMrp(saved.getMrp());
        batchRepository.save(batch);

        InventoryMovement movement = new InventoryMovement();
        movement.setMedicine(saved);
        movement.setBatchNumber(saved.getBatchNumber());
        movement.setMovementType("STOCK_IN");
        movement.setQuantityChange(saved.getStock());
        movement.setReason("Initial catalog entry");
        movement.setPerformedBy("Admin");
        movementRepository.save(movement);

        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<MedicineResponse> getAllMedicines() {
        return medicineRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public MedicineResponse getMedicineById(Long id) {
        Medicine medicine = medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with id: " + id));
        return toResponse(medicine);
    }

    @Override
    @Transactional
    public MedicineResponse updateMedicine(Long id, MedicineRequest request) {
        Medicine existing = medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with id: " + id));

        if (request.getBarcode() != null && !request.getBarcode().isBlank()) {
            medicineRepository.findByBarcode(request.getBarcode().trim()).ifPresent(other -> {
                if (!other.getId().equals(id)) {
                    throw new DuplicateResourceException(
                            "Another medicine already uses barcode '" + request.getBarcode() + "'");
                }
            });
        }

        int previousStock = existing.getStock();
        applyRequestToEntity(request, existing);
        Medicine saved = medicineRepository.save(existing);

        int delta = saved.getStock() - previousStock;
        if (delta != 0) {
            InventoryMovement movement = new InventoryMovement();
            movement.setMedicine(saved);
            movement.setBatchNumber(saved.getBatchNumber());
            movement.setMovementType("ADJUSTMENT");
            movement.setQuantityChange(delta);
            movement.setReason("Updated via Medicine Management");
            movement.setPerformedBy("Admin");
            movementRepository.save(movement);
        }

        return toResponse(saved);
    }

    @Override
    @Transactional
    public void deleteMedicine(Long id) {
        Medicine existing = medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with id: " + id));

        movementRepository.deleteAll(movementRepository.findByMedicineIdOrderByCreatedAtDesc(id));
        batchRepository.deleteAll(batchRepository.findByMedicineId(id));
        medicineRepository.delete(existing);
    }

    @Override
    @Transactional(readOnly = true)
    public List<MedicineResponse> searchMedicines(String query, String category, String schedule) {
        return medicineRepository.searchMedicines(query, category, schedule).stream()
                .map(this::toResponse)
                .toList();
    }

    private void applyRequestToEntity(MedicineRequest req, Medicine med) {
        med.setName(req.getName().trim());
        med.setGenericName(req.getGenericName().trim());
        med.setSchedule(req.getSchedule().trim());
        med.setBatchNumber(req.getBatchNumber().trim().toUpperCase());
        med.setBarcode(req.getBarcode() != null && !req.getBarcode().isBlank() ? req.getBarcode().trim() : null);
        med.setHsnCode(req.getHsnCode() != null ? req.getHsnCode().trim() : "30049099");
        med.setPackSize(req.getPackSize() != null ? req.getPackSize().trim() : "10 Tablets / Strip");
        med.setStock(req.getStock());
        med.setReorderLevel(req.getReorderLevel());
        med.setMrp(req.getMrp());
        med.setPurchasePrice(req.getPurchasePrice());
        med.setGstRate(req.getGstRate());
        med.setExpiryDate(req.getExpiryDate());
        med.setRackLocation(req.getRackLocation() != null ? req.getRackLocation().trim() : "A-01");

        String catName = (req.getCategory() == null || req.getCategory().isBlank())
                ? "General" : req.getCategory().trim();
        Category category = categoryRepository.findByNameIgnoreCase(catName)
                .orElseGet(() -> categoryRepository.save(new Category(catName, catName + " medicines")));
        med.setCategory(category);

        String mfgName = (req.getManufacturer() == null || req.getManufacturer().isBlank())
                ? "Generic Pharma Ltd" : req.getManufacturer().trim();
        Manufacturer manufacturer = manufacturerRepository.findByNameIgnoreCase(mfgName)
                .orElseGet(() -> manufacturerRepository.save(new Manufacturer(mfgName, "India")));
        med.setManufacturer(manufacturer);

        if (req.getSupplierId() != null) {
            Supplier supplier = supplierRepository.findById(req.getSupplierId())
                    .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + req.getSupplierId()));
            med.setSupplier(supplier);
        }
    }

    private MedicineResponse toResponse(Medicine m) {
        MedicineResponse res = new MedicineResponse();
        res.setId(m.getId());
        res.setName(m.getName());
        res.setGenericName(m.getGenericName());
        res.setCategory(m.getCategory() != null ? m.getCategory().getName() : "General");
        res.setManufacturer(m.getManufacturer() != null ? m.getManufacturer().getName() : "—");
        if (m.getSupplier() != null) {
            res.setSupplierId(m.getSupplier().getId());
            res.setSupplierName(m.getSupplier().getName());
        }
        res.setSchedule(m.getSchedule());
        res.setBatchNumber(m.getBatchNumber());
        res.setBarcode(m.getBarcode());
        res.setHsnCode(m.getHsnCode());
        res.setPackSize(m.getPackSize());
        res.setStock(m.getStock());
        res.setReorderLevel(m.getReorderLevel());
        res.setMrp(m.getMrp());
        res.setPurchasePrice(m.getPurchasePrice());
        res.setGstRate(m.getGstRate());
        res.setExpiryDate(m.getExpiryDate());
        res.setRackLocation(m.getRackLocation());
        res.setStockStatus(computeStockStatus(m));
        res.setCreatedAt(m.getCreatedAt());
        res.setUpdatedAt(m.getUpdatedAt());
        return res;
    }

    private String computeStockStatus(Medicine m) {
        long daysLeft = ChronoUnit.DAYS.between(LocalDate.now(), m.getExpiryDate());
        if (daysLeft < 0) return "EXPIRED";
        if (daysLeft <= 30) return "EXPIRING_SOON";
        if (m.getStock() <= 0) return "OUT_OF_STOCK";
        if (m.getStock() <= m.getReorderLevel()) return "LOW_STOCK";
        return "IN_STOCK";
    }
}
