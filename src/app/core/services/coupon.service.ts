import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CouponRequest,
  CouponResponse,
  CouponValidateRequest,
  CouponValidateResponse,
} from '../models/coupon.models';

@Injectable({ providedIn: 'root' })
export class CouponService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/coupons`;

  validate(payload: CouponValidateRequest): Observable<CouponValidateResponse> {
    return this.http.post<CouponValidateResponse>(`${this.baseUrl}/validate`, payload);
  }

  create(payload: CouponRequest): Observable<CouponResponse> {
    return this.http.post<CouponResponse>(this.baseUrl, payload);
  }

  listForRestaurant(restaurantId: string): Observable<CouponResponse[]> {
    return this.http.get<CouponResponse[]>(`${this.baseUrl}/restaurant/${restaurantId}`);
  }

  listAllForAdmin(): Observable<CouponResponse[]> {
    return this.http.get<CouponResponse[]>(`${this.baseUrl}/admin`);
  }

  toggleActive(id: string): Observable<CouponResponse> {
    return this.http.patch<CouponResponse>(`${this.baseUrl}/${id}/toggle-active`, {});
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
