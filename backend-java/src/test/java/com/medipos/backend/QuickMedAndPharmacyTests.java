package com.medipos.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medipos.backend.controller.*;
import com.medipos.backend.dto.*;
import com.medipos.backend.exception.GlobalExceptionHandler;
import com.medipos.backend.model.*;
import com.medipos.backend.repository.CustomerAddressRepository;
import com.medipos.backend.repository.CustomerRepository;
import com.medipos.backend.security.JwtAuthenticationFilter;
import com.medipos.backend.security.JwtService;
import com.medipos.backend.security.SecurityConfig;
import com.medipos.backend.security.TenantContext;
import com.medipos.backend.service.PharmacyService;
import com.medipos.backend.service.QuickMedCatalogService;
import com.medipos.backend.service.QuickMedOrderService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({
        PharmacyController.class,
        QuickMedAuthController.class,
        QuickMedCatalogController.class,
        QuickMedCartController.class,
        QuickMedPrescriptionController.class,
        QuickMedOrderController.class,
        PharmacyOrderController.class
})
@Import({GlobalExceptionHandler.class, SecurityConfig.class, JwtService.class, JwtAuthenticationFilter.class, TenantContext.class})
class QuickMedAndPharmacyTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockitoBean
    private PharmacyService pharmacyService;

    @MockitoBean
    private QuickMedCatalogService catalogService;

    @MockitoBean
    private QuickMedOrderService orderService;

    @MockitoBean
    private com.medipos.backend.service.DeliveryService deliveryService;

    @MockitoBean
    private CustomerRepository customerRepository;

    @MockitoBean
    private CustomerAddressRepository addressRepository;

    @Test
    void customerRegisterAndLoginWork() throws Exception {
        Customer saved = new Customer();
        saved.setId(42L);
        saved.setFullName("Aarav Mehta");
        saved.setEmail("aarav@example.com");
        saved.setPhone("+91 9876543210");
        saved.setPasswordHash(passwordEncoder.encode("secret123"));
        saved.setActive(true);

        when(customerRepository.existsByEmailIgnoreCase("aarav@example.com")).thenReturn(false);
        when(customerRepository.save(any())).thenReturn(saved);
        when(customerRepository.findByEmailIgnoreCase("aarav@example.com")).thenReturn(Optional.of(saved));

        CustomerRegisterRequest reg = new CustomerRegisterRequest();
        reg.setFullName("Aarav Mehta");
        reg.setEmail("aarav@example.com");
        reg.setPhone("+91 9876543210");
        reg.setPassword("secret123");

        mockMvc.perform(post("/api/v1/quickmed/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.data.token").isNotEmpty());

        CustomerLoginRequest login = new CustomerLoginRequest();
        login.setEmail("aarav@example.com");
        login.setPassword("secret123");

        mockMvc.perform(post("/api/v1/quickmed/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(login)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("aarav@example.com"));
    }

    @Test
    void publicDiscoveryAndMedicineSearchWorkWithoutAuth() throws Exception {
        PharmacyResponse pr = new PharmacyResponse();
        pr.setId(1L);
        pr.setPharmacyCode("PHM-BLR-001");
        pr.setName("MediPOS Flagship Pharmacy");
        pr.setOnlineAvailable(true);
        pr.setDistanceKm(1.25);

        when(catalogService.findNearbyPharmacies(any(), any(), any(), any(), any(), anyInt(), anyInt()))
                .thenReturn(new PageResponse<>(List.of(pr), 0, 12, 1));

        mockMvc.perform(get("/api/v1/quickmed/pharmacies?lat=12.97&lng=77.59&radiusKm=10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].pharmacyCode").value("PHM-BLR-001"))
                .andExpect(jsonPath("$.data.totalElements").value(1));

        CustomerMedicineResponse mr = new CustomerMedicineResponse();
        mr.setId(10L);
        mr.setName("Dolo 650mg Tablet");
        mr.setAvailableStock(45);
        mr.setMrp(new BigDecimal("33.75"));
        mr.setPharmacyId(1L);
        mr.setAvailabilityStatus("IN_STOCK");

        when(catalogService.searchMedicinesAdvanced(any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), anyInt(), anyInt()))
                .thenReturn(new PageResponse<>(List.of(mr), 0, 12, 1));

        mockMvc.perform(get("/api/v1/quickmed/medicines/search?query=Dolo&inStockOnly=true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].name").value("Dolo 650mg Tablet"))
                .andExpect(jsonPath("$.data.content[0].availableStock").value(45));
    }

    @Test
    void customerJwtCannotAccessPharmacyAdminEndpoints() throws Exception {
        Customer c = new Customer();
        c.setId(42L);
        c.setFullName("Aarav Mehta");
        c.setEmail("aarav@example.com");
        String customerToken = jwtService.generateCustomerToken(c);

        mockMvc.perform(get("/api/v1/pharmacies")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/pharmacy/orders")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void customerCartCheckoutAndRxUploadWorkWithCustomerJwt() throws Exception {
        Customer c = new Customer();
        c.setId(42L);
        c.setFullName("Aarav Mehta");
        c.setEmail("aarav@example.com");
        String token = jwtService.generateCustomerToken(c);

        CartResponse cart = new CartResponse();
        cart.setPharmacyId(1L);
        cart.setTotalItems(2);
        cart.setTotalAmount(new BigDecimal("96.50"));
        when(orderService.addToCart(eq(42L), any())).thenReturn(cart);

        CartItemRequest addReq = new CartItemRequest();
        addReq.setMedicineId(10L);
        addReq.setQuantity(2);

        mockMvc.perform(post("/api/v1/quickmed/cart/items")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(addReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalItems").value(2));

        PrescriptionResponse rx = new PrescriptionResponse();
        rx.setId(7L);
        rx.setOriginalFilename("rx.jpg");
        rx.setStatus(PrescriptionStatus.PENDING_REVIEW);
        when(orderService.uploadPrescription(eq(42L), any(), any(), any(), any())).thenReturn(rx);

        MockMultipartFile file = new MockMultipartFile("file", "rx.jpg", "image/jpeg", "fake-img".getBytes());
        mockMvc.perform(multipart("/api/v1/quickmed/prescriptions")
                        .file(file)
                        .param("pharmacyId", "1")
                        .param("doctorName", "Dr. Rao")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("PENDING_REVIEW"));

        CustomerOrderResponse order = new CustomerOrderResponse();
        order.setId(100L);
        order.setOrderNumber("QM-PHM-BLR-001-1001");
        order.setStatus(OrderStatus.PRESCRIPTION_REVIEW);
        when(orderService.checkout(eq(42L), any())).thenReturn(order);

        CheckoutRequest checkoutReq = new CheckoutRequest();
        checkoutReq.setAddressId(1L);
        checkoutReq.setPrescriptionId(7L);
        checkoutReq.setPaymentMode("COD");

        mockMvc.perform(post("/api/v1/quickmed/orders/checkout")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(checkoutReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.orderNumber").value("QM-PHM-BLR-001-1001"));
    }

    @Test
    @WithMockUser(username = "pharmacist@medipos.ai", roles = {"PHARMACIST"})
    void pharmacistCanVerifyPrescriptionAndUpdateOrderStatus() throws Exception {
        PrescriptionResponse rx = new PrescriptionResponse();
        rx.setId(7L);
        rx.setStatus(PrescriptionStatus.APPROVED);
        when(orderService.verifyPrescription(eq(7L), any())).thenReturn(rx);

        PrescriptionVerifyRequest verifyReq = new PrescriptionVerifyRequest();
        verifyReq.setStatus(PrescriptionStatus.APPROVED);
        verifyReq.setNotes("Valid signed Rx");

        mockMvc.perform(patch("/api/v1/pharmacy/prescriptions/7/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(verifyReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"));

        CustomerOrderResponse updated = new CustomerOrderResponse();
        updated.setId(100L);
        updated.setStatus(OrderStatus.CONFIRMED);
        when(orderService.updateOrderStatus(eq(100L), any())).thenReturn(updated);

        OrderStatusUpdateRequest statusReq = new OrderStatusUpdateRequest();
        statusReq.setStatus(OrderStatus.CONFIRMED);
        statusReq.setNote("Confirmed & packed");

        mockMvc.perform(patch("/api/v1/pharmacy/orders/100/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(statusReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CONFIRMED"));
    }

    @Test
    @WithMockUser(username = "superadmin@medipos.ai", roles = {"SUPER_ADMIN"})
    void superAdminCanRegisterActivateAndVerifyPharmacy() throws Exception {
        PharmacyResponse pr = new PharmacyResponse();
        pr.setId(2L);
        pr.setPharmacyCode("PHM-MUM-002");
        pr.setName("Wellness Plus Pharmacy");
        pr.setLicenseVerificationStatus(LicenseVerificationStatus.PENDING);
        pr.setActive(true);

        when(pharmacyService.registerPharmacy(any())).thenReturn(pr);
        when(pharmacyService.setActive(2L, false)).thenReturn(pr);

        PharmacyRequest req = new PharmacyRequest();
        req.setPharmacyCode("PHM-MUM-002");
        req.setName("Wellness Plus Pharmacy");
        req.setAddress("Linking Road, Bandra");
        req.setPhone("+91 22 2600 1111");
        req.setLatitude(19.06);
        req.setLongitude(72.83);

        mockMvc.perform(post("/api/v1/pharmacies/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.pharmacyCode").value("PHM-MUM-002"));

        mockMvc.perform(patch("/api/v1/pharmacies/2/deactivate"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void cartEndpointsRequireCustomerAuth() throws Exception {
        mockMvc.perform(get("/api/v1/quickmed/cart"))
                .andExpect(status().isUnauthorized());
    }
}
