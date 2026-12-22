import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  DeliveryFeeEstimateResponse,
  PageResponse,
  PlanType,
  RestaurantBillingResponse,
  RestaurantClosure,
  RestaurantClosureRequest,
  RestaurantInvoiceResponse,
  RestaurantPatchRequest,
  RestaurantRequest,
  RestaurantResponse,
  RestaurantScheduleRequest,
  RestaurantScheduleResponse,
} from '../models';

@Injectable({
  providedIn: 'root',
})
export class RestaurantService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/restaurants`;

  findAll(): Observable<RestaurantResponse[]> {
    return this.http.get<RestaurantResponse[]>(this.baseUrl);
  }

  findAllPaged(page = 0, size = 20): Observable<PageResponse<RestaurantResponse>> {
    const params = new HttpParams().set('page', String(page)).set('size', String(size));
    return this.http.get<PageResponse<RestaurantResponse>>(`${this.baseUrl}/paged`, { params });
  }

  findById(id: string): Observable<RestaurantResponse> {
    return this.http.get<RestaurantResponse>(`${this.baseUrl}/${id}`);
  }

  findNearby(lat: number, lon: number, radiusKm = 10): Observable<RestaurantResponse[]> {
    const params = new HttpParams()
      .set('lat', lat.toString())
      .set('lon', lon.toString())
      .set('radiusKm', radiusKm.toString());
    return this.http.get<RestaurantResponse[]>(`${this.baseUrl}/nearby`, { params });
  }

  estimateDelivery(id: string, lat: number, lon: number): Observable<DeliveryFeeEstimateResponse> {
    const params = new HttpParams()
      .set('lat', lat.toString())
      .set('lon', lon.toString());
    return this.http.get<DeliveryFeeEstimateResponse>(`${this.baseUrl}/${id}/delivery-estimate`, {
      params,
    });
  }

  create(dto: RestaurantRequest): Observable<RestaurantResponse> {
    return this.http.post<RestaurantResponse>(this.baseUrl, dto);
  }

  update(id: string, dto: RestaurantRequest): Observable<RestaurantResponse> {
    return this.http.put<RestaurantResponse>(`${this.baseUrl}/${id}`, dto);
  }

  patch(id: string, dto: RestaurantPatchRequest): Observable<RestaurantResponse> {
    return this.http.patch<RestaurantResponse>(`${this.baseUrl}/${id}`, dto);
  }

  toggleOpenStatus(id: string): Observable<RestaurantResponse> {
    return this.http.patch<RestaurantResponse>(`${this.baseUrl}/${id}/toggle-open`, {});
  }

  uploadImage(id: string, file: File): Observable<RestaurantResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.patch<RestaurantResponse>(`${this.baseUrl}/${id}/image`, formData);
  }

  deleteImage(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/image`);
  }

  uploadBanner(id: string, file: File): Observable<RestaurantResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.patch<RestaurantResponse>(`${this.baseUrl}/${id}/banner`, formData);
  }

  deleteBanner(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/banner`);
  }

  getSchedule(id: string): Observable<RestaurantScheduleResponse> {
    return this.http.get<RestaurantScheduleResponse>(`${this.baseUrl}/${id}/schedule`);
  }

  updateSchedule(
    id: string,
    dto: RestaurantScheduleRequest
  ): Observable<RestaurantScheduleResponse> {
    return this.http.put<RestaurantScheduleResponse>(`${this.baseUrl}/${id}/schedule`, dto);
  }

  addClosure(id: string, dto: RestaurantClosureRequest): Observable<RestaurantClosure> {
    return this.http.post<RestaurantClosure>(`${this.baseUrl}/${id}/closures`, dto);
  }

  deleteClosure(id: string, closureId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/closures/${closureId}`);
  }

  getBilling(id: string): Observable<RestaurantBillingResponse> {
    return this.http.get<RestaurantBillingResponse>(`${this.baseUrl}/${id}/billing`);
  }

  generateMonthlyPixInvoice(id: string): Observable<RestaurantInvoiceResponse> {
    return this.http.post<RestaurantInvoiceResponse>(`${this.baseUrl}/${id}/billing/pix-invoice`, {});
  }

  changePlan(id: string, planType: PlanType): Observable<RestaurantBillingResponse> {
    return this.http.patch<RestaurantBillingResponse>(`${this.baseUrl}/${id}/billing/plan`, {
      planType,
    });
  }
}
