import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Courier,
  CourierInvite,
  CourierRegistration,
  Delivery,
  OrderResponse,
} from '../models';

@Injectable({
  providedIn: 'root',
})
export class CourierService {
  private readonly http = inject(HttpClient);
  private readonly teamsUrl = `${environment.apiUrl}/couriers/restaurant`;
  private readonly invitesUrl = `${environment.apiUrl}/courier-invites`;
  private readonly deliveriesUrl = `${environment.apiUrl}/deliveries`;

  // Equipe do restaurante
  getTeam(restaurantId: string): Observable<Courier[]> {
    return this.http.get<Courier[]>(`${this.teamsUrl}/${restaurantId}`);
  }

  createInvite(restaurantId: string): Observable<CourierInvite> {
    return this.http.post<CourierInvite>(`${this.teamsUrl}/${restaurantId}/invites`, {});
  }

  removeCourier(restaurantId: string, courierId: string): Observable<void> {
    return this.http.delete<void>(`${this.teamsUrl}/${restaurantId}/${courierId}`);
  }

  /** `null` libera a entrega para toda a equipe. */
  assignCourier(orderId: string, courierId: string | null): Observable<OrderResponse> {
    return this.http.put<OrderResponse>(`${this.deliveriesUrl}/${orderId}/courier`, { courierId });
  }

  // Convite
  previewInvite(token: string): Observable<CourierInvite> {
    return this.http.get<CourierInvite>(`${this.invitesUrl}/${encodeURIComponent(token)}`);
  }

  registerWithInvite(token: string, dto: CourierRegistration): Observable<void> {
    return this.http.post<void>(`${this.invitesUrl}/${encodeURIComponent(token)}/register`, dto);
  }

  acceptInvite(token: string): Observable<void> {
    return this.http.post<void>(`${this.invitesUrl}/${encodeURIComponent(token)}/accept`, {});
  }

  // Entregas do entregador
  getAvailable(): Observable<Delivery[]> {
    return this.http.get<Delivery[]>(`${this.deliveriesUrl}/available`);
  }

  getMine(): Observable<Delivery[]> {
    return this.http.get<Delivery[]>(`${this.deliveriesUrl}/mine`);
  }

  claim(orderId: string): Observable<Delivery> {
    return this.http.post<Delivery>(`${this.deliveriesUrl}/${orderId}/claim`, {});
  }

  start(orderId: string): Observable<Delivery> {
    return this.http.post<Delivery>(`${this.deliveriesUrl}/${orderId}/start`, {});
  }

  complete(orderId: string, code: string): Observable<void> {
    return this.http.post<void>(`${this.deliveriesUrl}/${orderId}/complete`, { code });
  }

  giveBack(orderId: string, reason?: string): Observable<void> {
    return this.http.post<void>(`${this.deliveriesUrl}/${orderId}/return`, { reason });
  }
}
