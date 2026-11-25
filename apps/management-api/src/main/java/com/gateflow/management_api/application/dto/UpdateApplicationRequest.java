package com.gateflow.management_api.application.dto;

import com.gateflow.management_api.application.entity.ApplicationStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateApplicationRequest(
        @NotBlank(message = "Application name is required")
        @Size(max = 120, message = "Application name cannot exceed 120 characters")
        String name,
        @Size(max = 500, message = "Description cannot exceed 500 characters")
        String description,
        ApplicationStatus status
        ) {

}
