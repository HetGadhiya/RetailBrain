package com.retailbrain.repository;

import com.retailbrain.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StoreRepository
        extends JpaRepository<Store, String> {

    // Find all stores of an organization
    List<Store> findByOrganization_OrganizationId(
            String organizationId
    );

    // Find a specific store within an organization
    Optional<Store> findByStoreIdAndOrganization_OrganizationId(
            String storeId,
            String organizationId
    );

    // Count stores of an organization
    long countByOrganization_OrganizationId(
            String organizationId
    );
}