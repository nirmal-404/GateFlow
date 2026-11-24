export interface OrganizationDto {
  id: string;
  name: string;
  slug: string;
  description?: string;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt?: string;
  updatedAt?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: 'Enterprise' | 'Team' | 'Developer';
  avatar?: string;
  description?: string;
}
