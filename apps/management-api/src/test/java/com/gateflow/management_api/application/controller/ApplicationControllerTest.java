package com.gateflow.management_api.application.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.gateflow.management_api.application.dto.ApplicationResponse;
import com.gateflow.management_api.application.dto.CreateApplicationRequest;
import com.gateflow.management_api.application.dto.UpdateApplicationRequest;
import com.gateflow.management_api.application.entity.ApplicationStatus;
import com.gateflow.management_api.application.service.ApplicationService;

@ExtendWith(MockitoExtension.class)
class ApplicationControllerTest {

    @Mock
    private ApplicationService applicationService;

    @InjectMocks
    private ApplicationController applicationController;

    private MockMvc mockMvc;
    private UUID organizationId;
    private UUID applicationId;
    private ApplicationResponse applicationResponse;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(applicationController).build();
        organizationId = UUID.randomUUID();
        applicationId = UUID.randomUUID();

        applicationResponse = new ApplicationResponse(
                applicationId,
                organizationId,
                "Payment Service",
                "payment-service",
                "Processes transactions",
                ApplicationStatus.ACTIVE,
                Instant.now(),
                Instant.now(),
                2L,
                1L
        );
    }

    @Test
    void createApplication_Success() throws Exception {
        when(applicationService.createApplication(eq(organizationId), any(CreateApplicationRequest.class)))
                .thenReturn(applicationResponse);

        String json = """
                {
                    "name": "Payment Service",
                    "slug": "payment-service",
                    "description": "Processes transactions"
                }
                """;

        mockMvc.perform(post("/api/v1/organizations/{organizationId}/applications", organizationId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(applicationId.toString()))
                .andExpect(jsonPath("$.name").value("Payment Service"))
                .andExpect(jsonPath("$.slug").value("payment-service"));
    }

    @Test
    void getApplicationsByOrganization_Success() throws Exception {
        when(applicationService.getApplicationsByOrganization(organizationId))
                .thenReturn(List.of(applicationResponse));

        mockMvc.perform(get("/api/v1/organizations/{organizationId}/applications", organizationId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(applicationId.toString()))
                .andExpect(jsonPath("$[0].name").value("Payment Service"))
                .andExpect(jsonPath("$[0].apiCount").value(2))
                .andExpect(jsonPath("$[0].apiKeyCount").value(1));
    }

    @Test
    void getApplicationByOrganization_Success() throws Exception {
        when(applicationService.getApplication(organizationId, applicationId))
                .thenReturn(applicationResponse);

        mockMvc.perform(get("/api/v1/organizations/{organizationId}/applications/{applicationId}", organizationId, applicationId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(applicationId.toString()))
                .andExpect(jsonPath("$.name").value("Payment Service"));
    }

    @Test
    void updateApplication_Success() throws Exception {
        when(applicationService.updateApplication(eq(organizationId), eq(applicationId), any(UpdateApplicationRequest.class)))
                .thenReturn(applicationResponse);

        String json = """
                {
                    "name": "Payment Service",
                    "description": "Updated description",
                    "status": "ACTIVE"
                }
                """;

        mockMvc.perform(put("/api/v1/organizations/{organizationId}/applications/{applicationId}", organizationId, applicationId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(applicationId.toString()));
    }

    @Test
    void deleteApplication_Success() throws Exception {
        doNothing().when(applicationService).deleteApplication(organizationId, applicationId);

        mockMvc.perform(delete("/api/v1/organizations/{organizationId}/applications/{applicationId}", organizationId, applicationId))
                .andExpect(status().isNoContent());
    }

    @Test
    void deactivateApplication_Success() throws Exception {
        ApplicationResponse inactiveResponse = new ApplicationResponse(
                applicationId, organizationId, "Payment Service", "payment-service",
                "Processes transactions", ApplicationStatus.INACTIVE, Instant.now(), Instant.now(), 2L, 1L
        );
        when(applicationService.updateApplicationStatus(organizationId, applicationId, ApplicationStatus.INACTIVE))
                .thenReturn(inactiveResponse);

        mockMvc.perform(patch("/api/v1/organizations/{organizationId}/applications/{applicationId}/deactivate", organizationId, applicationId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INACTIVE"));
    }

    @Test
    void reactivateApplication_Success() throws Exception {
        when(applicationService.updateApplicationStatus(organizationId, applicationId, ApplicationStatus.ACTIVE))
                .thenReturn(applicationResponse);

        mockMvc.perform(patch("/api/v1/organizations/{organizationId}/applications/{applicationId}/reactivate", organizationId, applicationId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }
}
