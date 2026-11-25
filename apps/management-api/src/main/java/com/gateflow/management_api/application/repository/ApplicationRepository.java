package com.gateflow.management_api.application.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.gateflow.management_api.application.entity.Application;

public interface ApplicationRepository extends JpaRepository<Application, UUID> {

    boolean existsByOrganizationIdAndSlug(UUID organizationId, String slug);

    boolean existsByOrganizationIdAndSlugAndIdNot(UUID organizationId, String slug, UUID id);

    List<Application> findAllByOrganizationId(UUID organizationId);

    Optional<Application> findByIdAndOrganizationId(UUID id, UUID organizationId);
}
