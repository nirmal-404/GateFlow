package com.gateflow.management_api.application.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.gateflow.management_api.application.dto.ApplicationResponse;
import com.gateflow.management_api.application.dto.CreateApplicationRequest;
import com.gateflow.management_api.application.dto.UpdateApplicationRequest;
import com.gateflow.management_api.application.entity.ApplicationStatus;
import com.gateflow.management_api.application.service.ApplicationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping("/organizations/{organizationId}/applications")
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationResponse createApplication(
            @PathVariable UUID organizationId,
            @Valid @RequestBody CreateApplicationRequest request) {

        return applicationService.createApplication(organizationId, request);
    }

    @GetMapping("/organizations/{organizationId}/applications")
    public List<ApplicationResponse> getApplicationsByOrganization(
            @PathVariable UUID organizationId) {

        return applicationService.getApplicationsByOrganization(organizationId);
    }

    @GetMapping("/organizations/{organizationId}/applications/{applicationId}")
    public ApplicationResponse getApplicationByOrganization(
            @PathVariable UUID organizationId,
            @PathVariable UUID applicationId) {

        return applicationService.getApplication(organizationId, applicationId);
    }

    @GetMapping("/applications/{applicationId}")
    public ApplicationResponse getApplication(
            @PathVariable UUID applicationId) {

        return applicationService.getApplication(applicationId);
    }

    @PutMapping("/organizations/{organizationId}/applications/{applicationId}")
    public ApplicationResponse updateApplication(
            @PathVariable UUID organizationId,
            @PathVariable UUID applicationId,
            @Valid @RequestBody UpdateApplicationRequest request) {

        return applicationService.updateApplication(organizationId, applicationId, request);
    }

    @DeleteMapping("/organizations/{organizationId}/applications/{applicationId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteApplication(
            @PathVariable UUID organizationId,
            @PathVariable UUID applicationId) {

        applicationService.deleteApplication(organizationId, applicationId);
    }

    @PatchMapping("/organizations/{organizationId}/applications/{applicationId}/deactivate")
    public ApplicationResponse deactivateApplication(
            @PathVariable UUID organizationId,
            @PathVariable UUID applicationId) {

        return applicationService.updateApplicationStatus(organizationId, applicationId, ApplicationStatus.INACTIVE);
    }

    @PatchMapping("/organizations/{organizationId}/applications/{applicationId}/reactivate")
    public ApplicationResponse reactivateApplication(
            @PathVariable UUID organizationId,
            @PathVariable UUID applicationId) {

        return applicationService.updateApplicationStatus(organizationId, applicationId, ApplicationStatus.ACTIVE);
    }
}
