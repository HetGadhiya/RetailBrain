package com.retailbrain;

import com.retailbrain.repository.OrganizationRepository;
import com.retailbrain.repository.StoreRepository;
import com.retailbrain.repository.AppUserRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional(readOnly = true)
class RepositoryTest {

    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private StoreRepository storeRepository;

    @Autowired
    private AppUserRepository appUserRepository;

    @Test
    void testRepositories() {

        String organizationId = "ORG001";

        var organization = organizationRepository
                .findById(organizationId)
                .orElseThrow();

        assertEquals(organizationId,
                organization.getOrganizationId());

        System.out.println(
                "Organization: " + organization.getName()
        );

        var stores = storeRepository
                .findByOrganization_OrganizationId(organizationId);

        assertFalse(stores.isEmpty());

        System.out.println(
                "Total Stores: " + stores.size()
        );

        for (var store : stores) {
            System.out.println(store.getName());

            assertEquals(
                    organizationId,
                    store.getOrganization().getOrganizationId()
            );
        }

        long users = appUserRepository
                .countByOrganization_OrganizationId(
                        organizationId
                );

        System.out.println("Total Users: " + users);
    }
}