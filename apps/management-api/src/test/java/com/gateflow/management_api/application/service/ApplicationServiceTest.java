package com.gateflow.management_api.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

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

@ExtendWith(MockitoExtension.class)
class ApplicationServiceTest {

    @Mock
    private ApplicationRepository applicationRepository;

    @Mock
    private OrganizationRepository organizationRepository;

    @Mock
    private OrganizationAuthorizationService authorizationService;

    @Mock
    private SubscriptionRepository subscriptionRepository;

    @Mock
    private ApiKeyRepository apiKeyRepository;

    @InjectMocks
    private ApplicationService applicationService;

    private UUID organizationId;
    private UUID applicationId;
    private Organization organization;
    private Application application;

    @BeforeEach
    void setUp() {
        organizationId = UUID.randomUUID();
        applicationId = UUID.randomUUID();

        organization = new Organization("Acme Corp", "acme-corp", "Description");
        ReflectionTestUtils.setField(organization, "id", organizationId);

        application = new Application(organization, "Payment Service", "payment-service", "Processes transactions");
        ReflectionTestUtils.setField(application, "id", applicationId);
    }

    @Test
    void createApplication_Success() {
        CreateApplicationRequest request = new CreateApplicationRequest(
                "Payment Service",
                "payment-service",
                "Processes transactions"
        );

        when(organizationRepository.findById(organizationId)).thenReturn(Optional.of(organization));
        when(applicationRepository.existsByOrganizationIdAndSlug(organizationId, "payment-service")).thenReturn(false);
        when(applicationRepository.save(any(Application.class))).thenReturn(application);
        when(subscriptionRepository.countByApplicationId(applicationId)).thenReturn(0L);
        when(apiKeyRepository.countByApplicationId(applicationId)).thenReturn(0L);

        ApplicationResponse response = applicationService.createApplication(organizationId, request);

        assertNotNull(response);
        assertEquals("Payment Service", response.name());
        assertEquals("payment-service", response.slug());
        assertEquals(ApplicationStatus.ACTIVE, response.status());
        verify(authorizationService).requirePermission(organizationId, OrganizationPermission.CREATE_APPLICATION);
    }

    @Test
    void createApplication_DuplicateSlug_ThrowsException() {
        CreateApplicationRequest request = new CreateApplicationRequest(
                "Payment Service",
                "payment-service",
                "Processes transactions"
        );

        when(organizationRepository.findById(organizationId)).thenReturn(Optional.of(organization));
        when(applicationRepository.existsByOrganizationIdAndSlug(organizationId, "payment-service")).thenReturn(true);

        assertThrows(ApplicationAlreadyExistsException.class, () ->
                applicationService.createApplication(organizationId, request));
    }

    @Test
    void createApplication_OrganizationNotFound_ThrowsException() {
        CreateApplicationRequest request = new CreateApplicationRequest("App", "app", "Desc");
        when(organizationRepository.findById(organizationId)).thenReturn(Optional.empty());

        assertThrows(OrganizationNotFoundException.class, () ->
                applicationService.createApplication(organizationId, request));
    }

    @Test
    void getApplication_Success() {
        when(applicationRepository.findByIdAndOrganizationId(applicationId, organizationId))
                .thenReturn(Optional.of(application));
        when(subscriptionRepository.countByApplicationId(applicationId)).thenReturn(2L);
        when(apiKeyRepository.countByApplicationId(applicationId)).thenReturn(3L);

        ApplicationResponse response = applicationService.getApplication(organizationId, applicationId);

        assertNotNull(response);
        assertEquals(applicationId, response.id());
        assertEquals(2L, response.apiCount());
        assertEquals(3L, response.apiKeyCount());
        verify(authorizationService).requirePermission(organizationId, OrganizationPermission.VIEW_APPLICATION);
    }

    @Test
    void getApplicationsByOrganization_Success() {
        when(applicationRepository.findAllByOrganizationId(organizationId)).thenReturn(List.of(application));
        when(subscriptionRepository.countByApplicationId(applicationId)).thenReturn(1L);
        when(apiKeyRepository.countByApplicationId(applicationId)).thenReturn(2L);

        List<ApplicationResponse> responses = applicationService.getApplicationsByOrganization(organizationId);

        assertEquals(1, responses.size());
        assertEquals("Payment Service", responses.get(0).name());
        verify(authorizationService).requirePermission(organizationId, OrganizationPermission.VIEW_APPLICATION);
    }

    @Test
    void updateApplication_Success() {
        UpdateApplicationRequest request = new UpdateApplicationRequest(
                "Updated Payment Service",
                "Updated description",
                ApplicationStatus.INACTIVE
        );

        when(applicationRepository.findByIdAndOrganizationId(applicationId, organizationId))
                .thenReturn(Optional.of(application));
        when(applicationRepository.save(any(Application.class))).thenReturn(application);

        ApplicationResponse response = applicationService.updateApplication(organizationId, applicationId, request);

        assertNotNull(response);
        assertEquals("Updated Payment Service", application.getName());
        assertEquals("Updated description", application.getDescription());
        assertEquals(ApplicationStatus.INACTIVE, application.getStatus());
        verify(authorizationService).requirePermission(organizationId, OrganizationPermission.UPDATE_APPLICATION);
    }

    @Test
    void deleteApplication_Success_WhenNoAssociatedResources() {
        when(applicationRepository.findByIdAndOrganizationId(applicationId, organizationId))
                .thenReturn(Optional.of(application));
        when(apiKeyRepository.countByApplicationId(applicationId)).thenReturn(0L);
        when(subscriptionRepository.countByApplicationId(applicationId)).thenReturn(0L);

        applicationService.deleteApplication(organizationId, applicationId);

        verify(applicationRepository).delete(application);
        verify(authorizationService).requirePermission(organizationId, OrganizationPermission.DELETE_APPLICATION);
    }

    @Test
    void deleteApplication_ThrowsException_WhenAssociatedApiKeysExist() {
        when(applicationRepository.findByIdAndOrganizationId(applicationId, organizationId))
                .thenReturn(Optional.of(application));
        when(apiKeyRepository.countByApplicationId(applicationId)).thenReturn(2L);
        when(subscriptionRepository.countByApplicationId(applicationId)).thenReturn(0L);

        assertThrows(ApplicationHasAssociatedResourcesException.class, () ->
                applicationService.deleteApplication(organizationId, applicationId));

        verify(applicationRepository, never()).delete(any());
    }

    @Test
    void deleteApplication_ThrowsException_WhenAssociatedSubscriptionsExist() {
        when(applicationRepository.findByIdAndOrganizationId(applicationId, organizationId))
                .thenReturn(Optional.of(application));
        when(apiKeyRepository.countByApplicationId(applicationId)).thenReturn(0L);
        when(subscriptionRepository.countByApplicationId(applicationId)).thenReturn(1L);

        assertThrows(ApplicationHasAssociatedResourcesException.class, () ->
                applicationService.deleteApplication(organizationId, applicationId));

        verify(applicationRepository, never()).delete(any());
    }

    @Test
    void updateApplicationStatus_Success() {
        when(applicationRepository.findByIdAndOrganizationId(applicationId, organizationId))
                .thenReturn(Optional.of(application));
        when(applicationRepository.save(any(Application.class))).thenReturn(application);

        ApplicationResponse response = applicationService.updateApplicationStatus(
                organizationId, applicationId, ApplicationStatus.INACTIVE);

        assertNotNull(response);
        assertEquals(ApplicationStatus.INACTIVE, application.getStatus());
        verify(authorizationService).requirePermission(organizationId, OrganizationPermission.UPDATE_APPLICATION);
    }
}
