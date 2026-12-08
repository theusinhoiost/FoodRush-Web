import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminRestaurantResponse,
  AdminUserResponse,
  AdminMetricsResponse,
  AdminUpdateCommissionRequest,
  AdminUpdateBillingRequest,
} from '../models';

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin`;

  getRestaurants(): Observable<AdminRestaurantResponse[]> {
    return this.http.get<AdminRestaurantResponse[]>(`${this.baseUrl}/restaurants`);
  }

  updateCommission(restaurantId: string, commissionRate: number): Observable<AdminRestaurantResponse> {
    const payload: AdminUpdateCommissionRequest = { commissionRate };
    return this.http.patch<AdminRestaurantResponse>(`${this.baseUrl}/restaurants/${restaurantId}/commission`, payload);
  }

  updateBilling(
    restaurantId: string,
    payload: AdminUpdateBillingRequest
  ): Observable<AdminRestaurantResponse> {
    return this.http.patch<AdminRestaurantResponse>(
      `${this.baseUrl}/restaurants/${restaurantId}/billing`,
      payload
    );
  }

  extendTrial(restaurantId: string, days = 30): Observable<AdminRestaurantResponse> {
    return this.http.post<AdminRestaurantResponse>(
      `${this.baseUrl}/restaurants/${restaurantId}/extend-trial`,
      {},
      { params: { days: String(days) } }
    );
  }

  getUsers(): Observable<AdminUserResponse[]> {
    return this.http.get<AdminUserResponse[]>(`${this.baseUrl}/users`);
  }

  toggleUserStatus(userId: string): Observable<AdminUserResponse> {
    return this.http.patch<AdminUserResponse>(`${this.baseUrl}/users/${userId}/toggle-status`, {});
  }

  getMetrics(): Observable<AdminMetricsResponse> {
    return this.http.get<AdminMetricsResponse>(`${this.baseUrl}/metrics`);
  }
}
