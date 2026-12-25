import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CourierService } from './courier.service';
import { environment } from '../../../environments/environment';

describe('CourierService', () => {
  let service: CourierService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CourierService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('libera a entrega para a equipe com courierId nulo', () => {
    service.assignCourier('o1', null).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/deliveries/o1/courier`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ courierId: null });
    req.flush({});
  });

  it('envia o motivo ao devolver e o código ao concluir', () => {
    service.giveBack('o1', 'Cliente ausente').subscribe();
    expect(http.expectOne(`${environment.apiUrl}/deliveries/o1/return`).request.body).toEqual({ reason: 'Cliente ausente' });
    service.complete('o1', '4821').subscribe();
    expect(http.expectOne(`${environment.apiUrl}/deliveries/o1/complete`).request.body).toEqual({ code: '4821' });
  });
});
