package com.medipos.backend.security;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((req, res, authException) -> {
                            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            res.setContentType("application/json");
                            res.getWriter().write(
                                    "{\"success\":false,\"message\":\"Unauthorized: valid JWT token required\"}");
                        })
                        .accessDeniedHandler((req, res, accessDeniedException) -> {
                            res.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            res.setContentType("application/json");
                            res.getWriter().write(
                                    "{\"success\":false,\"message\":\"Forbidden: insufficient role permissions\"}");
                        })
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(
                                "/api/v1/health",
                                "/api/v1/auth/login",
                                "/api/v1/quickmed/auth/register",
                                "/api/v1/quickmed/auth/login",
                                "/api/v1/delivery/auth/register",
                                "/api/v1/delivery/auth/login",
                                "/ws/**"
                        ).permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/quickmed/pharmacies",
                                "/api/v1/quickmed/pharmacies/*",
                                "/api/v1/quickmed/pharmacies/*/medicines",
                                "/api/v1/quickmed/pharmacies/*/medicines/*",
                                "/api/v1/quickmed/medicines/search",
                                "/api/v1/quickmed/medicines/discover",
                                "/api/v1/quickmed/categories",
                                "/api/v1/quickmed/orders/track/*"
                        ).permitAll()
                        .requestMatchers("/api/v1/quickmed/prescriptions/*/file").authenticated()
                        .requestMatchers("/api/v1/quickmed/**").hasRole("CUSTOMER")
                        .requestMatchers("/api/v1/delivery/**").hasRole("DELIVERY_PARTNER")
                        .requestMatchers("/api/v1/pharmacy/**").hasAnyRole(
                                "SUPER_ADMIN", "ADMIN", "PHARMACIST", "CASHIER", "INVENTORY_MANAGER", "PURCHASE_MANAGER")
                        .requestMatchers("/api/v1/**").hasAnyRole(
                                "SUPER_ADMIN", "ADMIN", "PHARMACIST", "CASHIER", "INVENTORY_MANAGER", "PURCHASE_MANAGER")
                        .anyRequest().permitAll()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
