import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  DateRange,
  OverviewMetricsResponse,
  TopApiResponse,
  TrafficAnalyticsResponse,
  TrafficInterval
} from '../models/overview.model';

@Injectable({
  providedIn: 'root'
})
export class OverviewService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = environment.apiBaseUrl;

  getOverviewMetrics(organizationId: string, range: DateRange = '7d'): Observable<OverviewMetricsResponse> {
    const params = new HttpParams().set('range', range);
    return this.http.get<OverviewMetricsResponse>(
      `${this.apiBase}/api/v1/organizations/${organizationId}/analytics/overview`,
      { params }
    );
  }

  getTrafficAnalytics(
    organizationId: string,
    range: DateRange = '7d',
    interval?: TrafficInterval
  ): Observable<TrafficAnalyticsResponse> {
    let params = new HttpParams().set('range', range);
    if (interval) {
      params = params.set('interval', interval);
    }
    return this.http.get<TrafficAnalyticsResponse>(
      `${this.apiBase}/api/v1/organizations/${organizationId}/analytics/traffic`,
      { params }
    );
  }

  getTopApis(
    organizationId: string,
    range: DateRange = '7d',
    limit: number = 5
  ): Observable<TopApiResponse[]> {
    const params = new HttpParams()
      .set('range', range)
      .set('limit', limit.toString());

    return this.http.get<TopApiResponse[]>(
      `${this.apiBase}/api/v1/organizations/${organizationId}/analytics/top-apis`,
      { params }
    );
  }
}

