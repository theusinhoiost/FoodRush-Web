import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AddressService } from './address.service';
import { environment } from '../../../environments/environment';

describe('AddressService (Multiple Saved Addresses)', () => {
  let service: AddressService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AddressService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AddressService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should list, add, set default, and delete saved user addresses', () => {
    service.getMyAddresses().subscribe((list) => {
      expect(list.length).toBe(1);
      expect(list[0].label).toBe('Casa');
    });
    const listReq = httpMock.expectOne(`${environment.apiUrl}/users/me/addresses`);
    expect(listReq.request.method).toBe('GET');
    listReq.flush([{ id: 'ua-1', label: 'Casa', isDefault: true, street: 'Av. Paulista', number: '1000', neighborhood: 'Bela Vista', city: 'São Paulo', state: 'SP' }]);

    service.addMyAddress({ label: 'Trabalho', street: 'Rua B', number: '200', neighborhood: 'Centro', city: 'São Paulo', state: 'SP', isDefault: false }).subscribe((created) => {
      expect(created.label).toBe('Trabalho');
    });
    const addReq = httpMock.expectOne(`${environment.apiUrl}/users/me/addresses`);
    expect(addReq.request.method).toBe('POST');
    addReq.flush({ id: 'ua-2', label: 'Trabalho', isDefault: false, street: 'Rua B', number: '200', neighborhood: 'Centro', city: 'São Paulo', state: 'SP' });

    service.setDefaultAddress('ua-2').subscribe((updated) => {
      expect(updated.isDefault).toBe(true);
    });
    const defReq = httpMock.expectOne(`${environment.apiUrl}/users/me/addresses/ua-2/default`);
    expect(defReq.request.method).toBe('PATCH');
    defReq.flush({ id: 'ua-2', label: 'Trabalho', isDefault: true });

    service.deleteMyAddress('ua-1').subscribe();
    const delReq = httpMock.expectOne(`${environment.apiUrl}/users/me/addresses/ua-1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null);
  });
});
