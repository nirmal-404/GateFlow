import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { OverviewService } from './overview.service';
import {
  OverviewMetricsResponse,
  TopApiResponse,
  TrafficAnalyticsResponse
} from '../models/overview.model';

describe('OverviewService', () => {
  let service: OverviewService;
  let httpMock: HttpTestingController;
  const orgId = '11111111-1111-1111-1111-111111111111';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        OverviewService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(OverviewService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch overview metrics with range param', () => {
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

    service.getOverviewMetrics(orgId, '7d').subscribe(res => {
      expect(res.totalRequests).toBe(1284592);
      expect(res.successRate).toBe(99.82);
    });

    const req = httpMock.expectOne(`http://localhost:8081/api/v1/organizations/${orgId}/analytics/overview?range=7d`);
    expect(req.request.method).toBe('GET');
    req.flush(mockMetrics);
  });

  it('should fetch traffic analytics with range and interval params', () => {
    const mockTraffic: TrafficAnalyticsResponse = {
      categories: ['2026-11-20', '2026-11-21'],
      total: [154200, 168400],
      successful: [153900, 168100],
      failed: [300, 300]
    };

    service.getTrafficAnalytics(orgId, '24h', 'hour').subscribe(res => {
      expect(res.categories.length).toBe(2);
      expect(res.total[0]).toBe(154200);
    });

    const req = httpMock.expectOne(`http://localhost:8081/api/v1/organizations/${orgId}/analytics/traffic?range=24h&interval=hour`);
    expect(req.request.method).toBe('GET');
    req.flush(mockTraffic);
  });

  it('should fetch top apis with range and limit params', () => {
    const mockApis: TopApiResponse[] = [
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

    service.getTopApis(orgId, '30d', 5).subscribe(res => {
      expect(res.length).toBe(1);
      expect(res[0].name).toBe('Payments API');
    });

    const req = httpMock.expectOne(`http://localhost:8081/api/v1/organizations/${orgId}/analytics/top-apis?range=30d&limit=5`);
    expect(req.request.method).toBe('GET');
    req.flush(mockApis);
  });
});
