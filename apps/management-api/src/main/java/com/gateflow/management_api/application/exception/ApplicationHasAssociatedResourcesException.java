package com.gateflow.management_api.application.exception;

public class ApplicationHasAssociatedResourcesException extends RuntimeException {

    public ApplicationHasAssociatedResourcesException(String message) {
        super(message);
    }
}
