package com.retailbrain.controller;

import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

import org.springframework.transaction.annotation.Transactional;

import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.retailbrain.dto.CurrentUser;
import com.retailbrain.dto.LoginRequest;
import com.retailbrain.dto.LoginResponse;

import com.retailbrain.entity.AppUser;

import com.retailbrain.repository.AppUserRepository;

import com.retailbrain.service.AuthService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    private final AppUserRepository appUserRepository;

    // Constructor Dependency Injection
    public AuthController(
            AuthService authService,
            AppUserRepository appUserRepository) {

        this.authService = authService;
        this.appUserRepository = appUserRepository;
    }

    // Login API
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        LoginResponse response = authService.login(request);

        return ResponseEntity.ok(response);
    }

    // Current Logged-in User API
    @GetMapping("/me")
    @Transactional(readOnly = true)
    public ResponseEntity<CurrentUser> getCurrentUser(
            @AuthenticationPrincipal Jwt token) {

        String userId = token.getSubject();

        String organizationId =
                token.getClaimAsString("organizationId");

        return appUserRepository
                .findByUserIdAndOrganization_OrganizationId(
                        userId,
                        organizationId
                )
                .filter(AppUser::isActive)
                .map(CurrentUser::from)
                .map(ResponseEntity::ok)
                .orElseGet(() ->
                        ResponseEntity
                                .status(HttpStatus.UNAUTHORIZED)
                                .build()
                );
    }

    // Authentication Exception Handling
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<Map<String, String>>
    handleAuthenticationException(
            AuthenticationException exception) {

        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(Map.of(
                        "message",
                        "Invalid credentials"
                ));
    }
}