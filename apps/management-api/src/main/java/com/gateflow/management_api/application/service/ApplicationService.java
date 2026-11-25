package com.gateflow.management_api.application.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gateflow.management_api.api_key.repository.ApiKeyRepository;
import com.gateflow.management_api.application.dto.ApplicationResponse;
import com.gateflow.management_api.application.dto.CreateApplicationRequest;
import com.gateflow.management_api.application.dto.UpdateApplicationRequest;
import com.gateflow.management_api.application.entity.Application;
import com.gateflow.management_api.application.entity.ApplicationStatus;
import com.gateflow.management_api.application.exception.ApplicationAlreadyExistsException;
import com.gateflow.management_api.application.exception.ApplicationHasAssociatedResourcesException;
import com.gateflow.management_api.application.exception.ApplicationNotFoundException;
import com.gateflow.management_api.application.repository.ApplicationRepository;
import com.gateflow.management_api.organization.entity.Organization;
import com.gateflow.management_api.organization.exception.OrganizationNotFoundException;
import com.gateflow.management_api.organization.repository.OrganizationRepository;
import com.gateflow.management_api.security.authorization.OrganizationAuthorizationService;
import com.gateflow.management_api.security.authorization.OrganizationPermission;
import com.gateflow.management_api.subscription.repository.SubscriptionRepository;

@Service
@Transactional
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationAuthorizationService authorizationService;
    private final SubscriptionRepository subscriptionRepository;
    private final ApiKeyRepository apiKeyRepository;

    public ApplicationService(
            ApplicationRepository applicationRepository,
            OrganizationRepository organizationRepository,
            OrganizationAuthorizationService authorizationService,
            SubscriptionRepository subscriptionRepository,
            ApiKeyRepository apiKeyRepository
    ) {
        this.applicationRepository = applicationRepository;
        this.organizationRepository = organizationRepository;
        this.authorizationService = authorizationService;
        this.subscriptionRepository = subscriptionRepository;
        this.apiKeyRepository = apiKeyRepository;
    }

    public ApplicationResponse createApplication(
            UUID organizationId,
            CreateApplicationRequest request
    ) {
        authorizationService.requirePermission(
                organizationId,
                OrganizationPermission.CREATE_APPLICATION
        );

        Organization organization = organizationRepository.findById(organizationId)
                .orElseThrow(() -> new OrganizationNotFoundException(
                        "Organization not found: " + organizationId
                ));

        if (applicationRepository.existsByOrganizationIdAndSlug(
                organizationId, request.slug())) {
            throw new ApplicationAlreadyExistsException(
                    "Application slug already exists in this organization: "
                    + request.slug()
            );
        }

        Application application = new Application(
                organization,
                request.name(),
                request.slug(),
                request.description()
        );

        return mapToResponse(applicationRepository.save(application));
    }

    @Transactional(readOnly = true)
    public ApplicationResponse getApplication(UUID applicationId) {
        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ApplicationNotFoundException(
                        "Application not found: " + applicationId
                ));

        authorizationService.requirePermission(
                application.getOrganization().getId(),
                OrganizationPermission.VIEW_APPLICATION
        );

        return mapToResponse(application);
    }

    @Transactional(readOnly = true)
    public ApplicationResponse getApplication(UUID organizationId, UUID applicationId) {
        authorizationService.requirePermission(
                organizationId,
                OrganizationPermission.VIEW_APPLICATION
        );

        Application application = applicationRepository.findByIdAndOrganizationId(applicationId, organizationId)
                .orElseThrow(() -> new ApplicationNotFoundException(
                        "Application not found: " + applicationId + " for organization: " + organizationId
                ));

        return mapToResponse(application);
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> getApplicationsByOrganization(
            UUID organizationId
    ) {
        authorizationService.requirePermission(
                organizationId,
                OrganizationPermission.VIEW_APPLICATION
        );

        return applicationRepository.findAllByOrganizationId(organizationId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    public ApplicationResponse updateApplication(
            UUID organizationId,
            UUID applicationId,
            UpdateApplicationRequest request
    ) {
        authorizationService.requirePermission(
                organizationId,
                OrganizationPermission.UPDATE_APPLICATION
        );

        Application application = applicationRepository.findByIdAndOrganizationId(applicationId, organizationId)
                .orElseThrow(() -> new ApplicationNotFoundException(
                        "Application not found: " + applicationId + " for organization: " + organizationId
                ));

        application.setName(request.name());
        application.setDescription(request.description());

        if (request.status() != null) {
            application.setStatus(request.status());
        }

        return mapToResponse(applicationRepository.save(application));
    }

    public void deleteApplication(UUID organizationId, UUID applicationId) {
        authorizationService.requirePermission(
                organizationId,
                OrganizationPermission.DELETE_APPLICATION
        );

        Application application = applicationRepository.findByIdAndOrganizationId(applicationId, organizationId)
                .orElseThrow(() -> new ApplicationNotFoundException(
                        "Application not found: " + applicationId + " for organization: " + organizationId
                ));

        long apiKeyCount = apiKeyRepository.countByApplicationId(applicationId);
        long subscriptionCount = subscriptionRepository.countByApplicationId(applicationId);

        if (apiKeyCount > 0 || subscriptionCount > 0) {
            StringBuilder reason = new StringBuilder();
            if (apiKeyCount > 0) {
                reason.append(apiKeyCount).append(" API key(s)");
            }
            if (subscriptionCount > 0) {
                if (!reason.isEmpty()) {
                    reason.append(" and ");
                }
                reason.append(subscriptionCount).append(" API subscription(s)");
            }
            throw new ApplicationHasAssociatedResourcesException(
                    "Cannot delete application '" + application.getName() + "' because it has "
                    + reason + ". Please deactivate the application instead or revoke associated resources first."
            );
        }

        applicationRepository.delete(application);
    }

    public ApplicationResponse updateApplicationStatus(
            UUID organizationId,
            UUID applicationId,
            ApplicationStatus newStatus
    ) {
        authorizationService.requirePermission(
                organizationId,
                OrganizationPermission.UPDATE_APPLICATION
        );

        Application application = applicationRepository.findByIdAndOrganizationId(applicationId, organizationId)
                .orElseThrow(() -> new ApplicationNotFoundException(
                        "Application not found: " + applicationId + " for organization: " + organizationId
                ));

        application.setStatus(newStatus);
        return mapToResponse(applicationRepository.save(application));
    }

    private ApplicationResponse mapToResponse(Application application) {
        long apiCount = subscriptionRepository.countByApplicationId(application.getId());
        long apiKeyCount = apiKeyRepository.countByApplicationId(application.getId());

        return new ApplicationResponse(
                application.getId(),
                application.getOrganization().getId(),
                application.getName(),
                application.getSlug(),
                application.getDescription(),
                application.getStatus(),
                application.getCreatedAt(),
                application.getUpdatedAt(),
                apiCount,
                apiKeyCount
        );
    }
}
