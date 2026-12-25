package com.retailbrain.repository;

import com.retailbrain.entity.AppUser;
import com.retailbrain.entity.Role;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AppUserRepository
        extends JpaRepository<AppUser, String> {

    // Find user during login
    Optional<AppUser> findByOrganization_OrganizationIdAndEmailIgnoreCase(
            String organizationId,
            String email
    );

    // Check duplicate email
    boolean existsByOrganization_OrganizationIdAndEmailIgnoreCase(
            String organizationId,
            String email
    );

    // Find all users of an organization
    List<AppUser> findByOrganization_OrganizationId(
            String organizationId
    );

    // Find a specific user within an organization
    Optional<AppUser> findByUserIdAndOrganization_OrganizationId(
            String userId,
            String organizationId
    );

    // Find users according to role
    List<AppUser> findByOrganization_OrganizationIdAndRole(
            String organizationId,
            Role role
    );

    // Find active users
    List<AppUser> findByOrganization_OrganizationIdAndActiveTrue(
            String organizationId
    );

    // Find users assigned to a specific store
    List<AppUser> findByOrganization_OrganizationIdAndStore_StoreId(
            String organizationId,
            String storeId
    );

    // Count total users
    long countByOrganization_OrganizationId(
            String organizationId
    );

    // Count active users
    long countByOrganization_OrganizationIdAndActiveTrue(
            String organizationId
    );

    // Count users according to role
    long countByOrganization_OrganizationIdAndRole(
            String organizationId,
            Role role
    );
}