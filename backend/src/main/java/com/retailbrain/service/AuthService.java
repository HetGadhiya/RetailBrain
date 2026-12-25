package com.retailbrain.service;

import java.time.Instant;
import java.nio.charset.StandardCharsets;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import com.retailbrain.dto.LoginRequest;
import com.retailbrain.dto.LoginResponse;
import com.retailbrain.entity.AppUser;
import com.retailbrain.repository.AppUserRepository;
import com.retailbrain.security.JwtService;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;

    private final AppUserRepository appUserRepository;

    private final JwtService jwtService;

    public AuthService(
            AuthenticationManager authenticationManager,
            AppUserRepository appUserRepository,
            JwtService jwtService) {

        this.authenticationManager = authenticationManager;
        this.appUserRepository = appUserRepository;
        this.jwtService = jwtService;
    }

    @Transactional
    public LoginResponse login(LoginRequest request) {

        // Validate BCrypt input length
        if (request.password()
                .getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new BadCredentialsException(
                    "Invalid credentials"
            );
        }

        // Step 1: Prepare username
        String username = request.organizationId()
                + "|"
                + request.email();

        // Step 2: Authenticate credentials
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        username,
                        request.password()
                )
        );

        // Step 3: Retrieve authenticated user
        AppUser user = appUserRepository
                .findByOrganization_OrganizationIdAndEmailIgnoreCase(
                        request.organizationId(),
                        request.email()
                )
                .orElseThrow(() ->
                        new BadCredentialsException(
                                "Invalid credentials"
                        )
                );

        if (!user.isActive()) {
            throw new BadCredentialsException(
                    "Invalid credentials"
            );
        }

        // Step 4: Generate JWT
        String token = jwtService.generateToken(user);

        // Step 5: Update last login
        user.setLastLogin(Instant.now());

        // Step 6: Get store ID
        String storeId = user.getStore() == null
                ? null
                : user.getStore().getStoreId();

        // Step 7: Return login response
        return new LoginResponse(
                token,
                "Bearer",
                jwtService.getExpirationSeconds(),
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name(),
                user.getOrganization().getOrganizationId(),
                storeId
        );
    }
}