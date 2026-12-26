package com.retailbrain.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

import org.springframework.transaction.annotation.Transactional;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('OWNER')")
public class AdminDashboardController {

    private final JdbcTemplate jdbcTemplate;

    public AdminDashboardController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // Store details
    public record StoreResponse(
            String id,
            String name
    ) {}

    // Employee details
    public record EmployeeResponse(
            String id,
            String name,
            String email,
            String role,
            String storeId,
            boolean active
    ) {}

    // Complete dashboard response
    public record DashboardResponse(
            String organization,
            List<StoreResponse> stores,
            List<EmployeeResponse> employees
    ) {}

    @GetMapping("/dashboard")
    @Transactional(readOnly = true)
    public ResponseEntity<DashboardResponse> getDashboard(
            @AuthenticationPrincipal Jwt jwt) {

        String organizationId =
                jwt.getClaimAsString("organizationId");

        // Get organization name
        String organization = jdbcTemplate.queryForObject(
                """
                SELECT name
                FROM organizations
                WHERE organization_id = ?
                """,
                String.class,
                organizationId
        );

        // Get all stores
        List<StoreResponse> stores = jdbcTemplate.query(
                """
                SELECT store_id, name
                FROM stores
                WHERE organization_id = ?
                ORDER BY name
                """,
                (rs, rowNum) -> new StoreResponse(
                        rs.getString("store_id"),
                        rs.getString("name")
                ),
                organizationId
        );

        // Get all managers and cashiers
        List<EmployeeResponse> employees = jdbcTemplate.query(
                """
                SELECT
                    user_id,
                    full_name,
                    email,
                    role,
                    store_id,
                    active
                FROM app_users
                WHERE organization_id = ?
                AND role IN ('MANAGER', 'CASHIER')
                ORDER BY full_name
                """,
                (rs, rowNum) -> new EmployeeResponse(
                        rs.getString("user_id"),
                        rs.getString("full_name"),
                        rs.getString("email"),
                        rs.getString("role"),
                        rs.getString("store_id"),
                        rs.getBoolean("active")
                ),
                organizationId
        );

        DashboardResponse response = new DashboardResponse(
                organization,
                stores,
                employees
        );

        return ResponseEntity.ok(response);
    }
}