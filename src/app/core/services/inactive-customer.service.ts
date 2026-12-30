import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  InactiveCustomerContactResponse,
  InactiveCustomerResponse,
  InactiveCustomersSummaryResponse,
  InactiveDaysFilter,
  PageResponse,
} from '../models';

@Injectable({
  providedIn: 'root',
})
export class InactiveCustomerService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/restaurants`;

  list(
    restaurantId: string,
    days: InactiveDaysFilter = 30,
    hideRecentlyContacted = false,
    page = 0,
    size = 20
  ): Observable<PageResponse<InactiveCustomerResponse>> {
    const params = new HttpParams()
      .set('days', days)
      .set('hideRecentlyContacted', hideRecentlyContacted)
      .set('page', page)
      .set('size', size);

    return this.http.get<PageResponse<InactiveCustomerResponse>>(
      `${this.baseUrl}/${restaurantId}/customers/inactive`,
      { params }
    );
  }

  getSummary(restaurantId: string): Observable<InactiveCustomersSummaryResponse> {
    return this.http.get<InactiveCustomersSummaryResponse>(
      `${this.baseUrl}/${restaurantId}/customers/inactive/summary`
    );
  }

  markContacted(
    restaurantId: string,
    customerId: string
  ): Observable<InactiveCustomerContactResponse> {
    return this.http.post<InactiveCustomerContactResponse>(
      `${this.baseUrl}/${restaurantId}/customers/${customerId}/contacted`,
      {}
    );
  }
}
