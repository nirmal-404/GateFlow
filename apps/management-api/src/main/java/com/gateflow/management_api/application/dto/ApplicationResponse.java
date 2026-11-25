package com.gateflow.management_api.application.dto;

import java.time.Instant;
import java.util.UUID;

import com.gateflow.management_api.application.entity.ApplicationStatus;

public record ApplicationResponse(
        UUID id,
        UUID organizationId,
        String name,
        String slug,
        String description,
        ApplicationStatus status,
        Instant createdAt,
        Instant updatedAt,
        Long apiCount,
        Long apiKeyCount
        ) {

    public ApplicationResponse(
            UUID id,
            UUID organizationId,
            String name,
            String slug,
            String description,
            ApplicationStatus status,
            Instant createdAt,
            Instant updatedAt
    ) {
        this(id, organizationId, name, slug, description, status, createdAt, updatedAt, 0L, 0L);
    }
}
