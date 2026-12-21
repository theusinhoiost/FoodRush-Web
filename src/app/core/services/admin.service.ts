import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminRestaurantResponse,
  AdminUserResponse,
  AdminMetricsResponse,
  AdminUpdateCommissionRequest,
  AdminUpdateBillingRequest,
  PageResponse,
  UserRole,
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

  getRestaurantsPaged(page = 0, size = 20): Observable<PageResponse<AdminRestaurantResponse>> {
    const params = new HttpParams().set('page', String(page)).set('size', String(size));
    return this.http.get<PageResponse<AdminRestaurantResponse>>(`${this.baseUrl}/restaurants/paged`, {
      params,
    });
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

  extendTrial(restaurantId: string, days = 7): Observable<AdminRestaurantResponse> {
    return this.http.post<AdminRestaurantResponse>(
      `${this.baseUrl}/restaurants/${restaurantId}/extend-trial`,
      {},
      { params: { days: String(days) } }
    );
  }

  updateSuspension(
    restaurantId: string,
    suspended: boolean,
    reason?: string
  ): Observable<AdminRestaurantResponse> {
    return this.http.patch<AdminRestaurantResponse>(
      `${this.baseUrl}/restaurants/${restaurantId}/suspension`,
      { suspended, reason }
    );
  }

  getUsers(): Observable<AdminUserResponse[]> {
    return this.http.get<AdminUserResponse[]>(`${this.baseUrl}/users`);
  }

  getUsersPaged(
    page = 0,
    size = 20,
    role?: UserRole
  ): Observable<PageResponse<AdminUserResponse>> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (role) {
      params = params.set('role', role);
    }
    return this.http.get<PageResponse<AdminUserResponse>>(`${this.baseUrl}/users/paged`, {
      params,
    });
  }

  toggleUserStatus(userId: string): Observable<AdminUserResponse> {
    return this.http.patch<AdminUserResponse>(`${this.baseUrl}/users/${userId}/toggle-status`, {});
  }

  getMetrics(): Observable<AdminMetricsResponse> {
    return this.http.get<AdminMetricsResponse>(`${this.baseUrl}/metrics`);
  }
}
