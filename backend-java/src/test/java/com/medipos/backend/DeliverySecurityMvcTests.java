package com.medipos.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medipos.backend.controller.DeliveryController;
import com.medipos.backend.controller.NotificationController;
import com.medipos.backend.dto.DeliveryPartnerRegisterRequest;
import com.medipos.backend.dto.DeliveryPartnerResponse;
import com.medipos.backend.exception.GlobalExceptionHandler;
import com.medipos.backend.model.Customer;
import com.medipos.backend.model.DeliveryPartner;
import com.medipos.backend.repository.CustomerNotificationRepository;
import com.medipos.backend.security.JwtAuthenticationFilter;
import com.medipos.backend.security.JwtService;
import com.medipos.backend.security.SecurityConfig;
import com.medipos.backend.security.TenantContext;
import com.medipos.backend.service.DeliveryService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({DeliveryController.class, NotificationController.class})
@Import({GlobalExceptionHandler.class, SecurityConfig.class, JwtService.class, JwtAuthenticationFilter.class, TenantContext.class})
class DeliverySecurityMvcTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JwtService jwtService;

    @MockitoBean private DeliveryService deliveryService;
    @MockitoBean private CustomerNotificationRepository notificationRepository;

    @Test
    void deliveryAuthRegisterIsPublicAndCustomerBlockedFromDeliveryApis() throws Exception {
        DeliveryPartnerResponse pr = new DeliveryPartnerResponse();
        pr.setId(7L);
        pr.setFullName("Kiran Kumar");
        pr.setToken("tok");
        when(deliveryService.register(any())).thenReturn(pr);

        DeliveryPartnerRegisterRequest req = new DeliveryPartnerRegisterRequest();
        req.setFullName("Kiran Kumar");
        req.setEmail("kiran@fleet.in");
        req.setPhone("+91 9000011111");
        req.setPassword("secret123");

        mockMvc.perform(post("/api/v1/delivery/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.fullName").value("Kiran Kumar"));

        // Customer JWT must be rejected on /api/v1/delivery/**
        Customer c = new Customer();
        c.setId(42L);
        c.setFullName("Asha");
        c.setEmail("asha@example.com");
        String custToken = jwtService.generateCustomerToken(c);

        mockMvc.perform(get("/api/v1/delivery/assignments")
                        .header("Authorization", "Bearer " + custToken))
                .andExpect(status().isForbidden());

        // Delivery partner JWT must be rejected on /api/v1/quickmed/notifications/**
        DeliveryPartner dp = new DeliveryPartner();
        dp.setId(7L);
        dp.setFullName("Kiran");
        dp.setEmail("kiran@fleet.in");
        String dpToken = jwtService.generateDeliveryPartnerToken(dp);

        mockMvc.perform(get("/api/v1/quickmed/notifications/unread-count")
                        .header("Authorization", "Bearer " + dpToken))
                .andExpect(status().isForbidden());
    }
}
