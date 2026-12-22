import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ReferralCreateRequest,
  ReferralResponse,
  ReferralStatus,
} from '../models/referral.models';

@Injectable({
  providedIn: 'root',
})
export class ReferralService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  createReferral(payload: ReferralCreateRequest): Observable<ReferralResponse> {
    return this.http.post<ReferralResponse>(`${this.apiUrl}/referrals`, payload);
  }

  listAdminReferrals(status?: ReferralStatus): Observable<ReferralResponse[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<ReferralResponse[]>(`${this.apiUrl}/admin/referrals`, { params });
  }

  markAsPaid(id: string): Observable<ReferralResponse> {
    return this.http.patch<ReferralResponse>(`${this.apiUrl}/admin/referrals/${id}/mark-paid`, {});
  }

  blockReferral(id: string, reason: string): Observable<ReferralResponse> {
    return this.http.patch<ReferralResponse>(`${this.apiUrl}/admin/referrals/${id}/block`, {
      reason,
    });
  }

  unblockReferral(id: string): Observable<ReferralResponse> {
    return this.http.patch<ReferralResponse>(`${this.apiUrl}/admin/referrals/${id}/unblock`, {});
  }
}
