package com.retailbrain.controller;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class SecurityTestController {

    // Only OWNER
    @GetMapping("/api/admin/test")
    public Map<String, Object> adminTest(
            Authentication authentication) {

        return Map.of(
                "message", "Admin access granted",
                "username", authentication.getName(),
                "roles", authentication.getAuthorities()
        );
    }

    // OWNER and MANAGER
    @GetMapping("/api/manager/test")
    public Map<String, Object> managerTest(
            Authentication authentication) {

        return Map.of(
                "message", "Manager access granted",
                "username", authentication.getName(),
                "roles", authentication.getAuthorities()
        );
    }

    // OWNER, MANAGER and CASHIER
    @GetMapping("/api/cashier/test")
    public Map<String, Object> cashierTest(
            Authentication authentication) {

        return Map.of(
                "message", "Cashier access granted",
                "username", authentication.getName(),
                "roles", authentication.getAuthorities()
        );
    }
}