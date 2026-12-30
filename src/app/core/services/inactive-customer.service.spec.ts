import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { InactiveCustomerService } from './inactive-customer.service';
import { environment } from '../../../environments/environment';

describe('InactiveCustomerService', () => {
  let service: InactiveCustomerService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(InactiveCustomerService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('consulta lista paginada de clientes sumidos com filtros', () => {
    let total = -1;
    service.list('rest-1', 60, true, 1, 10).subscribe((page) => {
      total = page.totalElements;
    });

    const req = http.expectOne(
      `${environment.apiUrl}/restaurants/rest-1/customers/inactive?days=60&hideRecentlyContacted=true&page=1&size=10`
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      content: [],
      page: 1,
      size: 10,
      totalElements: 4,
      totalPages: 1,
      first: false,
      last: true,
    });
    expect(total).toBe(4);
  });

  it('consulta resumo de sumidos 15/30/60 dias', () => {
    let count30 = -1;
    service.getSummary('rest-1').subscribe((res) => {
      count30 = res.inactive30DaysCount;
    });

    const req = http.expectOne(`${environment.apiUrl}/restaurants/rest-1/customers/inactive/summary`);
    expect(req.request.method).toBe('GET');
    req.flush({
      inactive15DaysCount: 5,
      inactive15DaysRevenue: 400,
      inactive30DaysCount: 3,
      inactive30DaysRevenue: 250,
      inactive60DaysCount: 1,
      inactive60DaysRevenue: 80,
      hasCompletedOrders: true,
      demo: false,
    });
    expect(count30).toBe(3);
  });

  it('registra contato de recompra via POST', () => {
    let recordedAt = '';
    service.markContacted('rest-1', 'cust-1').subscribe((res) => {
      recordedAt = res.lastContactedAt;
    });

    const req = http.expectOne(
      `${environment.apiUrl}/restaurants/rest-1/customers/cust-1/contacted`
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({
      restaurantId: 'rest-1',
      customerId: 'cust-1',
      lastContactedAt: '2026-12-30T14:00:00Z',
    });
    expect(recordedAt).toBe('2026-12-30T14:00:00Z');
  });
});
