import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  AccessibilityIndicator,
  AnalyticalReport,
  ComparisonKind,
  ComparisonItemInput,
  ComparisonResult,
  DashboardFilter,
  DashboardFilterOptions,
  DashboardOverview,
  DashboardProfile,
  DashboardSettingsDto,
  EventDetail,
  EventOccupancy,
  PageResult,
  ReportRequest,
  RetentionIndicator,
  UpdateDashboardSettingsDto,
} from '@repo/utils';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class DashboardApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/dashboard`;

  overview(
    filter: DashboardFilter,
    trigger: 'OPEN' | 'REFRESH',
    comparePreviousYear: boolean,
  ): Observable<DashboardOverview> {
    const params = this.filterParams(filter)
      .set('trigger', trigger)
      .set('comparePreviousYear', String(comparePreviousYear));
    return this.http.get<DashboardOverview>(`${this.baseUrl}/overview`, {
      params,
    });
  }

  profile(filter: DashboardFilter): Observable<DashboardProfile> {
    return this.http.get<DashboardProfile>(`${this.baseUrl}/profile`, {
      params: this.filterParams(filter),
    });
  }

  accessibility(
    filter: DashboardFilter,
  ): Observable<AccessibilityIndicator> {
    return this.http.get<AccessibilityIndicator>(
      `${this.baseUrl}/accessibility`,
      { params: this.filterParams(filter) },
    );
  }

  retention(filter: DashboardFilter): Observable<RetentionIndicator> {
    return this.http.get<RetentionIndicator>(`${this.baseUrl}/retention`, {
      params: this.filterParams(filter),
    });
  }

  events(
    filter: DashboardFilter,
    sortBy: string,
    sortDir: 'asc' | 'desc',
    page: number,
    pageSize: number,
  ): Observable<PageResult<EventOccupancy>> {
    const params = this.filterParams(filter)
      .set('sortBy', sortBy)
      .set('sortDir', sortDir)
      .set('page', String(page))
      .set('pageSize', String(pageSize));
    return this.http.get<PageResult<EventOccupancy>>(
      `${this.baseUrl}/events`,
      { params },
    );
  }

  eventDetail(
    eventId: string,
    filter: DashboardFilter,
  ): Observable<EventDetail> {
    return this.http.get<EventDetail>(
      `${this.baseUrl}/events/${eventId}`,
      { params: this.filterParams(filter) },
    );
  }

  compare(
    kind: ComparisonKind,
    items: ComparisonItemInput[],
    filter: DashboardFilter,
  ): Observable<ComparisonResult> {
    return this.http.post<ComparisonResult>(
      `${this.baseUrl}/comparisons`,
      { kind, items },
      { params: this.filterParams(filter) },
    );
  }

  report(request: ReportRequest): Observable<AnalyticalReport> {
    return this.http.post<AnalyticalReport>(
      `${this.baseUrl}/reports`,
      request,
    );
  }

  settings(): Observable<DashboardSettingsDto> {
    return this.http.get<DashboardSettingsDto>(`${this.baseUrl}/settings`);
  }

  updateSettings(
    settings: UpdateDashboardSettingsDto,
  ): Observable<DashboardSettingsDto> {
    return this.http.put<DashboardSettingsDto>(
      `${this.baseUrl}/settings`,
      settings,
    );
  }

  filterOptions(): Observable<DashboardFilterOptions> {
    return this.http.get<DashboardFilterOptions>(
      `${this.baseUrl}/filters`,
    );
  }

  private filterParams(filter: DashboardFilter): HttpParams {
    let params = new HttpParams().set('preset', filter.preset);
    if (filter.startDate) {
      params = params.set('startDate', filter.startDate);
    }
    if (filter.endDate) {
      params = params.set('endDate', filter.endDate);
    }
    for (const categoryId of filter.categoryIds ?? []) {
      params = params.append('categoryIds', categoryId);
    }
    for (const ageBand of filter.ageBands ?? []) {
      params = params.append('ageBands', ageBand);
    }
    for (const neighborhood of filter.neighborhoods ?? []) {
      params = params.append('neighborhoods', neighborhood);
    }
    for (const postalCode of filter.postalCodes ?? []) {
      params = params.append('postalCodes', postalCode);
    }
    for (const disabilityType of filter.disabilityTypes ?? []) {
      params = params.append('disabilityTypes', disabilityType);
    }
    return params;
  }
}
