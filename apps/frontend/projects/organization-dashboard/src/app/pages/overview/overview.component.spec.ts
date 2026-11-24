import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { OverviewComponent } from './overview.component';
import { OverviewService } from '../../core/services/overview.service';
import { NavigationService } from '../../core/services/navigation.service';
import {
  OverviewMetricsResponse,
  TopApiResponse,
  TrafficAnalyticsResponse
} from '../../core/models/overview.model';

describe('OverviewComponent', () => {
  let component: OverviewComponent;
  let fixture: ComponentFixture<OverviewComponent>;
  let overviewServiceSpy: jasmine.SpyObj<OverviewService>;

  const mockMetrics: OverviewMetricsResponse = {
    totalRequests: 1284592,
    successfulRequests: 1282279,
    failedRequests: 2313,
    successRate: 99.82,
    avgLatencyMs: 124,
    totalRequestsChangePct: 12.8,
    successRateChangePct: 0.4,
    avgLatencyChangePct: -8.2,
    activeApiKeys: 24,
    period: '7d'
  };

  const mockTraffic: TrafficAnalyticsResponse = {
    categories: ['2026-11-20', '2026-11-21'],
    total: [154200, 168400],
    successful: [153900, 168100],
    failed: [300, 300]
  };

  const mockTopApis: TopApiResponse[] = [
    {
      id: 'api-1',
      name: 'Payments API',
      path: '/v1/payments',
      method: 'POST',
      requests: 542190,
      successRate: 99.91,
      avgLatencyMs: 142
    }
  ];

  let navService: NavigationService;

  beforeEach(async () => {
    overviewServiceSpy = jasmine.createSpyObj('OverviewService', [
      'getOverviewMetrics',
      'getTrafficAnalytics',
      'getTopApis'
    ]);

    overviewServiceSpy.getOverviewMetrics.and.returnValue(of(mockMetrics));
    overviewServiceSpy.getTrafficAnalytics.and.returnValue(of(mockTraffic));
    overviewServiceSpy.getTopApis.and.returnValue(of(mockTopApis));

    await TestBed.configureTestingModule({
      imports: [OverviewComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OverviewService, useValue: overviewServiceSpy },
        NavigationService
      ]
    }).compileComponents();

    navService = TestBed.inject(NavigationService);
    navService.selectOrganization({
      id: 'org-test-1',
      name: 'Test Corp',
      slug: 'test-corp',
      plan: 'Team'
    });

    fixture = TestBed.createComponent(OverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load analytics on init and transform data correctly', () => {
    expect(overviewServiceSpy.getOverviewMetrics).toHaveBeenCalled();
    expect(overviewServiceSpy.getTrafficAnalytics).toHaveBeenCalled();
    expect(overviewServiceSpy.getTopApis).toHaveBeenCalled();

    expect(component.isLoading()).toBeFalse();
    expect(component.kpiMetrics().length).toBe(4);
    expect(component.kpiMetrics()[0].value).toBe('1,284,592');
    expect(component.trafficData().categories.length).toBe(2);
    expect(component.topApis().length).toBe(1);
    expect(component.topApis()[0].name).toBe('Payments API');
  });

  it('should refetch analytics with hour interval when 24h range selected', () => {
    component.setDateRange('24h');
    fixture.detectChanges();

    expect(overviewServiceSpy.getTrafficAnalytics).toHaveBeenCalledWith(
      jasmine.any(String),
      '24h',
      'hour'
    );
  });

  it('should set error state on 401 Unauthorized', () => {
    overviewServiceSpy.getOverviewMetrics.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );
    overviewServiceSpy.getTrafficAnalytics.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );
    overviewServiceSpy.getTopApis.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );

    component.refreshDashboard();
    fixture.detectChanges();

    expect(component.errorState()).toBe('AUTH_401');
    expect(component.errorMessage()).toContain('session has expired');
    expect(component.isLoading()).toBeFalse();
  });

  it('should set error state on 403 Forbidden', () => {
    overviewServiceSpy.getOverviewMetrics.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 403 }))
    );
    overviewServiceSpy.getTrafficAnalytics.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 403 }))
    );
    overviewServiceSpy.getTopApis.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 403 }))
    );

    component.refreshDashboard();
    fixture.detectChanges();

    expect(component.errorState()).toBe('FORBIDDEN_403');
    expect(component.errorMessage()).toContain('permission');
    expect(component.isLoading()).toBeFalse();
  });

  it('should set error state on network or connection failure', () => {
    overviewServiceSpy.getOverviewMetrics.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 0 }))
    );
    overviewServiceSpy.getTrafficAnalytics.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 0 }))
    );
    overviewServiceSpy.getTopApis.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 0 }))
    );

    component.refreshDashboard();
    fixture.detectChanges();

    expect(component.errorState()).toBe('NETWORK_ERROR');
    expect(component.errorMessage()).toContain('Unable to connect');
  });
});
