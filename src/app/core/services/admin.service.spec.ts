import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminService } from './admin.service';
import { environment } from '../../../environments/environment';

describe('AdminService (Billing & Trial)', () => {
  let service: AdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AdminService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should update restaurant billing model to SUBSCRIPTION via PATCH', () => {
    service
      .updateBilling('rest-001', {
        billingModel: 'SUBSCRIPTION',
        commissionRate: 0,
        monthlyFee: 129.9,
      })
      .subscribe((res) => {
        expect(res.billingModel).toBe('SUBSCRIPTION');
        expect(res.monthlyFee).toBe(129.9);
      });

    const req = httpMock.expectOne(`${environment.apiUrl}/admin/restaurants/rest-001/billing`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({
      billingModel: 'SUBSCRIPTION',
      commissionRate: 0,
      monthlyFee: 129.9,
    });
    req.flush({
      id: 'rest-001',
      tradeName: 'Burger Rush',
      billingModel: 'SUBSCRIPTION',
      monthlyFee: 129.9,
      commissionRate: 0,
      subscriptionStatus: 'ACTIVE',
      inActiveTrial: false,
      trialDaysRemaining: 0,
    });
  });

  it('should extend restaurant free trial by 30 days via POST', () => {
    service.extendTrial('rest-001', 30).subscribe((res) => {
      expect(res.inActiveTrial).toBe(true);
      expect(res.trialDaysRemaining).toBe(52);
    });

    const req = httpMock.expectOne(
      `${environment.apiUrl}/admin/restaurants/rest-001/extend-trial?days=30`
    );
    expect(req.request.method).toBe('POST');
    req.flush({
      id: 'rest-001',
      tradeName: 'Burger Rush',
      inActiveTrial: true,
      trialDaysRemaining: 52,
      subscriptionStatus: 'TRIAL',
    });
  });
});
