package com.medipos.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medipos.backend.controller.*;
import com.medipos.backend.dto.MedicineRequest;
import com.medipos.backend.dto.MedicineResponse;
import com.medipos.backend.dto.PurchaseOrderRequest;
import com.medipos.backend.dto.SupplierRequest;
import com.medipos.backend.exception.GlobalExceptionHandler;
import com.medipos.backend.model.PurchaseOrder;
import com.medipos.backend.model.Supplier;
import com.medipos.backend.repository.InvoiceRepository;
import com.medipos.backend.repository.MedicineRepository;
import com.medipos.backend.repository.PharmacyRepository;
import com.medipos.backend.repository.PurchaseOrderRepository;
import com.medipos.backend.repository.SupplierRepository;
import com.medipos.backend.security.JwtAuthenticationFilter;
import com.medipos.backend.security.JwtService;
import com.medipos.backend.security.SecurityConfig;
import com.medipos.backend.security.TenantContext;
import com.medipos.backend.service.MedicineService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({
        HealthController.class,
        MedicineController.class,
        SupplierController.class,
        PurchaseOrderController.class,
        AnalyticsController.class
})
@Import({GlobalExceptionHandler.class, SecurityConfig.class, JwtService.class, JwtAuthenticationFilter.class, TenantContext.class})
class MediPosMySqlTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private MedicineService medicineService;

    @MockitoBean
    private SupplierRepository supplierRepository;

    @MockitoBean
    private PurchaseOrderRepository purchaseOrderRepository;

    @MockitoBean
    private MedicineRepository medicineRepository;

    @MockitoBean
    private InvoiceRepository invoiceRepository;

    @MockitoBean
    private PharmacyRepository pharmacyRepository;

    @Test
    void healthEndpointReturnsUpWhenMySqlResponds() throws Exception {
        when(jdbcTemplate.queryForObject("SELECT 1", Integer.class)).thenReturn(1);

        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("UP"))
                .andExpect(jsonPath("$.data.databaseStatus").value("CONNECTED"));
    }

    @Test
    void protectedEndpointReturns401WithoutJwt() throws Exception {
        mockMvc.perform(get("/api/v1/medicines"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @WithMockUser(username = "owner@medipos.ai", roles = {"ADMIN"})
    void medicineEndpointsWorkWithValidation() throws Exception {
        MedicineRequest req = new MedicineRequest();
        req.setName("Dolo 650mg Tablet");
        req.setGenericName("Paracetamol IP 650mg");
        req.setBatchNumber("DL26A104");
        req.setStock(50);
        req.setReorderLevel(20);
        req.setMrp(new BigDecimal("33.75"));
        req.setPurchasePrice(new BigDecimal("24.50"));
        req.setGstRate(12);
        req.setExpiryDate(LocalDate.of(2028, 4, 30));

        MedicineResponse res = new MedicineResponse();
        res.setId(1L);
        res.setName("Dolo 650mg Tablet");
        res.setStock(50);

        when(medicineService.createMedicine(any())).thenReturn(res);
        when(medicineService.getAllMedicines()).thenReturn(List.of(res));

        mockMvc.perform(post("/api/v1/medicines")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.name").value("Dolo 650mg Tablet"));

        mockMvc.perform(get("/api/v1/medicines"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].stock").value(50));
    }

    @Test
    @WithMockUser(username = "superadmin@medipos.ai", roles = {"SUPER_ADMIN"})
    void supplierAndPurchaseOrderEndpointsWork() throws Exception {
        Supplier sup = new Supplier(
                "Apollo MedDistributors Pvt Ltd", "Rajesh Sharma", "+91 98450 11223",
                "orders@apollomeddist.in", "Bengaluru, KA", "29AABCA4412D1Z5",
                "KA-BLR-20B-44109", "Net 30 Days"
        );
        sup.setId(1L);

        when(supplierRepository.save(any())).thenReturn(sup);
        when(supplierRepository.findById(1L)).thenReturn(Optional.of(sup));
        when(supplierRepository.findAll()).thenReturn(List.of(sup));
        when(pharmacyRepository.findAll()).thenReturn(List.of());

        SupplierRequest sReq = new SupplierRequest();
        sReq.setName("Apollo MedDistributors Pvt Ltd");
        sReq.setContactPerson("Rajesh Sharma");
        sReq.setPhone("+91 98450 11223");
        sReq.setGstin("29AABCA4412D1Z5");
        sReq.setDrugLicense("KA-BLR-20B-44109");

        mockMvc.perform(post("/api/v1/suppliers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name").value("Apollo MedDistributors Pvt Ltd"));

        PurchaseOrder po = new PurchaseOrder();
        po.setId(10L);
        po.setPoNumber("PO-2026-401");
        po.setSupplier(sup);
        po.setItemsSummary("Dolo 650 (50)");
        po.setTotalAmount(new BigDecimal("1225.00"));
        po.setStatus("Ordered");

        when(purchaseOrderRepository.count()).thenReturn(0L);
        when(purchaseOrderRepository.save(any())).thenReturn(po);

        PurchaseOrderRequest poReq = new PurchaseOrderRequest();
        poReq.setSupplierId(1L);
        poReq.setItemsSummary("Dolo 650 (50)");
        poReq.setTotalAmount(new BigDecimal("1225.00"));

        mockMvc.perform(post("/api/v1/purchase-orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(poReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.poNumber").value("PO-2026-401"));
    }

    @Test
    @WithMockUser(username = "superadmin@medipos.ai", roles = {"SUPER_ADMIN"})
    void dashboardAndAiInsightsEndpointsReturnOk() throws Exception {
        MedicineResponse med = new MedicineResponse();
        med.setId(1L);
        med.setName("Augmentin 625 Duo");
        med.setCategory("Antibiotics");
        med.setSchedule("Schedule H");
        med.setStock(10);
        med.setReorderLevel(30);
        med.setPurchasePrice(new BigDecimal("158.00"));
        med.setExpiryDate(LocalDate.now().plusDays(15));

        when(medicineService.getAllMedicines()).thenReturn(List.of(med));
        when(medicineRepository.findAll()).thenReturn(List.of());
        when(invoiceRepository.findAllByOrderByDateDesc()).thenReturn(List.of());
        when(supplierRepository.count()).thenReturn(2L);
        when(purchaseOrderRepository.findAll()).thenReturn(List.of());

        mockMvc.perform(get("/api/v1/dashboard/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.medicineCount").value(1))
                .andExpect(jsonPath("$.data.supplierCount").value(2));

        mockMvc.perform(get("/api/v1/ai/insights"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.scheduleHCount").value(1))
                .andExpect(jsonPath("$.data.expiringSoonCount").value(1));
    }
}
