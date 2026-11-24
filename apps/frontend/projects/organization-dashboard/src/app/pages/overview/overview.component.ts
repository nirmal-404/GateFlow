import { Component, computed, effect, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  DateRange,
  KpiMetric,
  TopApi,
  TrafficInterval,
  TrafficSeries
} from '../../core/models/overview.model';
import { NavigationService } from '../../core/services/navigation.service';
import { OverviewService } from '../../core/services/overview.service';
import { KpiCardComponent } from './components/kpi-card/kpi-card.component';
import { TrafficChartComponent } from './components/traffic-chart/traffic-chart.component';
import { TopApisTableComponent } from './components/top-apis-table/top-apis-table.component';
import { RecentActivityComponent } from './components/recent-activity/recent-activity.component';

export type ErrorType = 'AUTH_401' | 'FORBIDDEN_403' | 'NETWORK_ERROR' | 'UNKNOWN' | null;

@Component({
  selector: 'app-overview',
  imports: [
    MatTooltipModule,
    KpiCardComponent,
    TrafficChartComponent,
    TopApisTableComponent,
    RecentActivityComponent
  ],
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.css'
})
export class OverviewComponent {
  private readonly navService = inject(NavigationService);
  private readonly overviewService = inject(OverviewService);

  readonly currentOrg = this.navService.currentOrganization;
  readonly selectedDateRange = signal<DateRange>('7d');

  // Loading & Error Signals
  readonly isLoading = signal<boolean>(true);
  readonly isRefreshing = signal<boolean>(false);
  readonly errorState = signal<ErrorType>(null);
  readonly errorMessage = signal<string>('');

  // Data Signals
  readonly kpiMetrics = signal<KpiMetric[]>([]);
  readonly trafficData = signal<TrafficSeries>({
    categories: [],
    total: [],
    successful: [],
    failed: []
  });
  readonly topApis = signal<TopApi[]>([]);

  readonly dateRanges: { id: DateRange; label: string }[] = [
    { id: '24h', label: 'Last 24 hours' },
    { id: '7d', label: 'Last 7 days' },
    { id: '30d', label: 'Last 30 days' }
  ];

  readonly greeting = computed<string>(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  });

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      const range = this.selectedDateRange();
      if (org?.id) {
        this.fetchAnalytics(org.id, range, false);
      }
    });
  }

  setDateRange(range: DateRange): void {
    if (this.selectedDateRange() === range) return;
    this.selectedDateRange.set(range);
  }

  refreshDashboard(): void {
    const org = this.currentOrg();
    if (!org?.id || this.isRefreshing()) return;
    this.fetchAnalytics(org.id, this.selectedDateRange(), true);
  }

  private fetchAnalytics(orgId: string, range: DateRange, isManualRefresh: boolean): void {
    if (isManualRefresh) {
      this.isRefreshing.set(true);
    } else {
      this.isLoading.set(true);
    }
    this.errorState.set(null);
    this.errorMessage.set('');

    const interval: TrafficInterval = range === '24h' ? 'hour' : 'day';

    forkJoin({
      metrics: this.overviewService.getOverviewMetrics(orgId, range),
      traffic: this.overviewService.getTrafficAnalytics(orgId, range, interval),
      topApis: this.overviewService.getTopApis(orgId, range, 5)
    }).subscribe({
      next: ({ metrics, traffic, topApis }) => {
        this.kpiMetrics.set(this.transformKpiMetrics(metrics, range));

        this.trafficData.set({
          categories: traffic.categories || [],
          total: traffic.total || [],
          successful: traffic.successful || [],
          failed: traffic.failed || []
        });

        this.topApis.set(
          (topApis || []).map(api => ({
            id: api.id,
            name: api.name,
            path: api.path,
            method: api.method,
            requests: (api.requests || 0).toLocaleString(),
            requestsCount: api.requests || 0,
            successRate: Number((api.successRate || 0).toFixed(2)),
            avgLatencyMs: Math.round(api.avgLatencyMs || 0)
          }))
        );

        this.isLoading.set(false);
        this.isRefreshing.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.isRefreshing.set(false);
        this.handleError(err);
      }
    });
  }

  private transformKpiMetrics(metrics: any, range: DateRange): KpiMetric[] {
    const periodComparisonText =
      range === '24h' ? 'vs. previous 24h' : range === '30d' ? 'vs. previous 30d' : 'vs. previous 7d';

    const formatPctChange = (pct: number | null): { text: string; positive: boolean } => {
      if (pct === null || pct === undefined) {
        return { text: '0.0%', positive: true };
      }
      const sign = pct > 0 ? '+' : '';
      return {
        text: `${sign}${pct.toFixed(1)}%`,
        positive: pct >= 0
      };
    };

    const reqChange = formatPctChange(metrics.totalRequestsChangePct);
    const successChange = formatPctChange(metrics.successRateChangePct);
    const latencyChange = formatPctChange(metrics.avgLatencyChangePct);

    return [
      {
        id: 'requests',
        title: 'Total API Requests',
        value: (metrics.totalRequests || 0).toLocaleString(),
        change: reqChange.text,
        isPositive: reqChange.positive,
        periodLabel: periodComparisonText,
        icon: 'requests'
      },
      {
        id: 'success',
        title: 'Success Rate',
        value: `${(metrics.successRate || 0).toFixed(2)}%`,
        change: successChange.text,
        isPositive: successChange.positive,
        periodLabel: periodComparisonText,
        icon: 'success'
      },
      {
        id: 'latency',
        title: 'Average Latency',
        value: `${Math.round(metrics.avgLatencyMs || 0)} ms`,
        change: latencyChange.text,
        isPositive: (metrics.avgLatencyChangePct || 0) <= 0,
        periodLabel: periodComparisonText,
        icon: 'latency'
      },
      {
        id: 'keys',
        title: 'Active API Keys',
        value: (metrics.activeApiKeys || 0).toLocaleString(),
        change: '',
        isPositive: true,
        periodLabel: 'Active keys across applications',
        icon: 'keys',
        supportingText: 'Active keys across applications.'
      }
    ];
  }

  private handleError(err: HttpErrorResponse): void {
    if (err.status === 401) {
      this.errorState.set('AUTH_401');
      this.errorMessage.set('Your session has expired or authentication credentials are missing. Please log in.');
    } else if (err.status === 403) {
      this.errorState.set('FORBIDDEN_403');
      this.errorMessage.set('You do not have permission to view analytics for this organization, or this membership is suspended.');
    } else if (err.status === 0 || err.status >= 500) {
      this.errorState.set('NETWORK_ERROR');
      this.errorMessage.set('Unable to connect to the GateFlow Management API. Please ensure the backend server is running.');
    } else {
      this.errorState.set('UNKNOWN');
      this.errorMessage.set(err.error?.message || 'An unexpected error occurred while loading analytics.');
    }
  }
}
