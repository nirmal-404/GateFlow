export type DateRange = '24h' | '7d' | '30d';
export type TrafficInterval = 'hour' | 'day' | 'week';

// Backend Response DTOs
export interface OverviewMetricsResponse {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  successRate: number;
  avgLatencyMs: number;
  totalRequestsChangePct: number | null;
  successRateChangePct: number | null;
  avgLatencyChangePct: number | null;
  activeApiKeys: number;
  period: string;
}

export interface TrafficAnalyticsResponse {
  categories: string[];
  total: number[];
  successful: number[];
  failed: number[];
}

export interface TopApiResponse {
  id: string;
  name: string;
  path: string;
  method: string;
  requests: number;
  successRate: number;
  avgLatencyMs: number;
}

// Frontend View Models
export interface KpiMetric {
  id: string;
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  periodLabel: string;
  icon: 'requests' | 'success' | 'latency' | 'keys';
  supportingText?: string;
}

export interface TrafficSeries {
  categories: string[];
  total: number[];
  successful: number[];
  failed: number[];
}

export interface TopApi {
  id: string;
  name: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | string;
  requests: string;
  requestsCount: number;
  successRate: number;
  avgLatencyMs: number;
}

export type ActivityType = 'key_created' | 'app_registered' | 'sub_activated' | 'key_revoked' | 'policy_updated';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  timestamp: string;
  user: string;
  badgeLabel: string;
  badgeType: 'success' | 'info' | 'warning' | 'danger';
}
