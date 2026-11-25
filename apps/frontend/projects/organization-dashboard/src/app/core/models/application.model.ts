export type ApplicationStatus = 'ACTIVE' | 'INACTIVE';

export interface Application {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description?: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
  apiCount?: number;
  apiKeyCount?: number;
}

export interface CreateApplicationPayload {
  name: string;
  slug: string;
  description?: string;
}

export interface UpdateApplicationPayload {
  name: string;
  description?: string;
  status?: ApplicationStatus;
}
