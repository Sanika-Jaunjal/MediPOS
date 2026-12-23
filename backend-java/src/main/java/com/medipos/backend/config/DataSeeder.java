package com.medipos.backend.config;

import com.medipos.backend.dto.MedicineRequest;
import com.medipos.backend.model.PurchaseOrder;
import com.medipos.backend.model.Supplier;
import com.medipos.backend.model.User;
import com.medipos.backend.repository.MedicineRepository;
import com.medipos.backend.repository.PurchaseOrderRepository;
import com.medipos.backend.repository.SupplierRepository;
import com.medipos.backend.repository.UserRepository;
import com.medipos.backend.service.MedicineService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final MedicineRepository medicineRepository;
    private final SupplierRepository supplierRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final MedicineService medicineService;

    public DataSeeder(
            MedicineRepository medicineRepository,
            SupplierRepository supplierRepository,
            PurchaseOrderRepository purchaseOrderRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            MedicineService medicineService) {
        this.medicineRepository = medicineRepository;
        this.supplierRepository = supplierRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.medicineService = medicineService;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        if (supplierRepository.count() == 0) {
            supplierRepository.saveAll(List.of(
                    new Supplier(
                            "Apollo MedDistributors Pvt Ltd",
                            "Rajesh Sharma",
                            "+91 98450 11223",
                            "orders@apollomeddist.in",
                            "Bengaluru, KA",
                            "29AABCA4412D1Z5",
                            "KA-BLR-20B-44109",
                            "Net 30 Days"
                    ),
                    new Supplier(
                            "Mahaveer Pharma Agencies",
                            "Vikram Jain",
                            "+91 98201 77432",
                            "dispatch@mahaveerpharma.co.in",
                            "Mumbai, MH",
                            "27AADFM8821K1Z9",
                            "MH-MUM-21B-78214",
                            "Net 15 Days"
                    )
            ));
        }

        seedPurchaseOrders();
        if (medicineRepository.count() > 0) {
            return;
        }

        Long defaultSupplierId = supplierRepository.findAll().stream()
                .findFirst()
                .map(Supplier::getId)
                .orElse(null);

        List<MedicineRequest> samples = List.of(
                buildReq("Dolo 650mg Tablet", "Paracetamol IP 650mg", "Analgesics", "Micro Labs Ltd",
                        defaultSupplierId, "OTC", "DL26A104", "8901234500101", "30049099",
                        "15 Tablets / Strip", 142, 35, "33.75", "24.50", 12,
                        LocalDate.of(2028, 4, 30), "A-01"),
                buildReq("Augmentin 625 Duo Tablet", "Amoxycillin 500mg + Clavulanic Acid 125mg", "Antibiotics", "GlaxoSmithKline (GSK)",
                        defaultSupplierId, "Schedule H", "AG26K18", "8901234500102", "30041020",
                        "10 Tablets / Strip", 22, 30, "204.50", "158.00", 12,
                        LocalDate.of(2027, 9, 30), "B-04"),
                buildReq("Pan-D Capsule PR", "Pantoprazole 40mg + Domperidone 30mg", "Gastrointestinal", "Alkem Laboratories",
                        defaultSupplierId, "Schedule H", "PD26M42", "8901234500103", "30049099",
                        "15 Capsules / Strip", 96, 25, "199.00", "146.00", 12,
                        LocalDate.of(2028, 2, 28), "C-02"),
                buildReq("Azithral 500 Tablet", "Azithromycin IP 500mg", "Antibiotics", "Alembic Pharmaceuticals",
                        defaultSupplierId, "Schedule H", "AZ25N09", "8901234500104", "30042019",
                        "5 Tablets / Strip", 18, 25, "132.40", "98.00", 12,
                        LocalDate.of(2027, 1, 8), "B-07"),
                buildReq("Telma 40 Tablet", "Telmisartan IP 40mg", "Cardiac", "Glenmark Pharmaceuticals",
                        defaultSupplierId, "Schedule H", "TL26C31", "8901234500105", "30049099",
                        "15 Tablets / Strip", 74, 20, "224.00", "168.00", 12,
                        LocalDate.of(2028, 6, 30), "D-01"),
                buildReq("Shelcal 500 Tablet", "Calcium 500mg + Vitamin D3 250 IU", "Vitamins & Supplements", "Torrent Pharmaceuticals",
                        defaultSupplierId, "OTC", "SH26H08", "8901234500107", "30045090",
                        "15 Tablets / Strip", 110, 30, "144.30", "105.00", 12,
                        LocalDate.of(2028, 5, 31), "E-03")
        );

        samples.forEach(medicineService::createMedicine);
        log.info("Seeded {} sample medicines into MySQL database.", samples.size());
    }

    private void seedPurchaseOrders() {
        if (purchaseOrderRepository.count() > 0) return;
        List<Supplier> allSuppliers = supplierRepository.findAll();
        if (allSuppliers.isEmpty()) return;

        Supplier first = allSuppliers.get(0);
        Supplier second = allSuppliers.size() > 1 ? allSuppliers.get(1) : first;

        PurchaseOrder po1 = new PurchaseOrder();
        po1.setPoNumber("PO-2026-401");
        po1.setSupplier(second);
        po1.setDate(LocalDate.now().minusDays(2));
        po1.setExpectedDate(LocalDate.now().plusDays(1));
        po1.setItemsSummary("Augmentin 625 Duo (50), Azithral 500 (40)");
        po1.setTotalAmount(new BigDecimal("11820.00"));
        po1.setStatus("In Transit");

        PurchaseOrder po2 = new PurchaseOrder();
        po2.setPoNumber("PO-2026-402");
        po2.setSupplier(first);
        po2.setDate(LocalDate.now().minusDays(6));
        po2.setExpectedDate(LocalDate.now().minusDays(3));
        po2.setItemsSummary("Dolo 650mg (60), Pan-D Capsule (45)");
        po2.setTotalAmount(new BigDecimal("8040.00"));
        po2.setStatus("Delivered");

        purchaseOrderRepository.saveAll(List.of(po1, po2));
        log.info("Seeded 2 sample purchase orders into MySQL database.");
    }

    private void seedUsers() {
        if (userRepository.count() > 0) return;
        String defaultHash = passwordEncoder.encode("MediPOS@2026");
        List<User> users = List.of(
                buildUser("Vikramaditya Rao", "superadmin@medipos.ai", "SUPER_ADMIN", defaultHash),
                buildUser("Dr. Arjun Nair", "owner@medipos.ai", "ADMIN", defaultHash),
                buildUser("Dr. Meera Iyer", "pharmacist@medipos.ai", "PHARMACIST", defaultHash),
                buildUser("Rohan Deshmukh", "cashier@medipos.ai", "CASHIER", defaultHash),
                buildUser("Sneha Kulkarni", "inventory@medipos.ai", "INVENTORY_MANAGER", defaultHash),
                buildUser("Karthik Menon", "purchase@medipos.ai", "PURCHASE_MANAGER", defaultHash)
        );
        userRepository.saveAll(users);
        log.info("Seeded {} role users into MySQL database.", users.size());
    }

    private User buildUser(String fullName, String email, String role, String passwordHash) {
        User u = new User();
        u.setFullName(fullName);
        u.setEmail(email);
        u.setRole(role);
        u.setPasswordHash(passwordHash);
        u.setActive(true);
        return u;
    }

    private MedicineRequest buildReq(
            String name, String genericName, String category, String manufacturer,
            Long supplierId, String schedule, String batchNumber, String barcode,
            String hsnCode, String packSize, int stock, int reorderLevel,
            String mrp, String purchasePrice, int gstRate, LocalDate expiryDate, String rackLocation) {
        MedicineRequest req = new MedicineRequest();
        req.setName(name);
        req.setGenericName(genericName);
        req.setCategory(category);
        req.setManufacturer(manufacturer);
        req.setSupplierId(supplierId);
        req.setSchedule(schedule);
        req.setBatchNumber(batchNumber);
        req.setBarcode(barcode);
        req.setHsnCode(hsnCode);
        req.setPackSize(packSize);
        req.setStock(stock);
        req.setReorderLevel(reorderLevel);
        req.setMrp(new BigDecimal(mrp));
        req.setPurchasePrice(new BigDecimal(purchasePrice));
        req.setGstRate(gstRate);
        req.setExpiryDate(expiryDate);
        req.setRackLocation(rackLocation);
        return req;
    }
}
