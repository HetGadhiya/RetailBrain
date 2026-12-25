package com.retailbrain.security;

import com.retailbrain.entity.AppUser;
import com.retailbrain.repository.AppUserRepository;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomUserDetailsService
        implements UserDetailsService {

    private final AppUserRepository appUserRepository;

    public CustomUserDetailsService(
            AppUserRepository appUserRepository) {

        this.appUserRepository = appUserRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username)
            throws UsernameNotFoundException {
        String[] parts = username.split("\\|", 2);

        if (parts.length != 2
                || parts[0].isBlank()
                || parts[1].isBlank()) {

            throw new UsernameNotFoundException(
                    "Invalid credentials"
            );
        }

        String organizationId = parts[0].trim();
        String email = parts[1].trim();

        AppUser appUser = appUserRepository
                .findByOrganization_OrganizationIdAndEmailIgnoreCase(
                        organizationId,
                        email
                )
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "Invalid credentials"
                        )
                );

        return User.builder()
                .username(
                        organizationId + "|" + appUser.getEmail()
                )
                .password(appUser.getPasswordHash())
                .roles(appUser.getRole().name())
                .disabled(!appUser.isActive())
                .build();
    }
}