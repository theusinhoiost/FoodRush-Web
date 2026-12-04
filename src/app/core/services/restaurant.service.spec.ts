import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RestaurantService } from './restaurant.service';
import { environment } from '../../../environments/environment';
import { RestaurantResponse } from '../models';

describe('RestaurantService', () => {
  let service: RestaurantService;
  let httpMock: HttpTestingController;
  const baseUrl = `${environment.apiUrl}/restaurants`;

  const mockRestaurant: RestaurantResponse = {
    id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
    ownerId: '22222222-2222-2222-2222-222222222222',
    tradeName: 'FoodRush Burger Artesanal',
    cnpj: '48555407000133',
    baseDeliveryFee: 6.9,
    isOpen: true,
    imageUrl: 'https://storage.example.com/restaurants/logo.webp',
    bannerUrl: 'https://storage.example.com/restaurant-banners/banner.webp',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RestaurantService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should upload restaurant logo image via PATCH /restaurants/{id}/image', () => {
    const file = new File(['logo-bytes'], 'logo.png', { type: 'image/png' });
    let result: RestaurantResponse | undefined;

    service.uploadImage(mockRestaurant.id, file).subscribe((res) => {
      result = res;
    });

    const req = httpMock.expectOne(`${baseUrl}/${mockRestaurant.id}/image`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('file')).toBe(file);

    req.flush(mockRestaurant);
    expect(result).toEqual(mockRestaurant);
  });

  it('should delete restaurant logo image via DELETE /restaurants/{id}/image', () => {
    let completed = false;

    service.deleteImage(mockRestaurant.id).subscribe(() => {
      completed = true;
    });

    const req = httpMock.expectOne(`${baseUrl}/${mockRestaurant.id}/image`);
    expect(req.request.method).toBe('DELETE');

    req.flush(null);
    expect(completed).toBe(true);
  });

  it('should upload restaurant banner image via PATCH /restaurants/{id}/banner', () => {
    const file = new File(['banner-bytes'], 'banner.webp', { type: 'image/webp' });
    let result: RestaurantResponse | undefined;

    service.uploadBanner(mockRestaurant.id, file).subscribe((res) => {
      result = res;
    });

    const req = httpMock.expectOne(`${baseUrl}/${mockRestaurant.id}/banner`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('file')).toBe(file);

    req.flush(mockRestaurant);
    expect(result?.bannerUrl).toBe(mockRestaurant.bannerUrl);
  });

  it('should delete restaurant banner image via DELETE /restaurants/{id}/banner', () => {
    let completed = false;

    service.deleteBanner(mockRestaurant.id).subscribe(() => {
      completed = true;
    });

    const req = httpMock.expectOne(`${baseUrl}/${mockRestaurant.id}/banner`);
    expect(req.request.method).toBe('DELETE');

    req.flush(null);
    expect(completed).toBe(true);
  });

  it('should fetch and update restaurant operating hours schedule', () => {
    service.getSchedule(mockRestaurant.id).subscribe((res) => {
      expect(res.autoScheduleEnabled).toBe(true);
    });
    const getReq = httpMock.expectOne(`${baseUrl}/${mockRestaurant.id}/schedule`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush({
      restaurantId: mockRestaurant.id,
      autoScheduleEnabled: true,
      effectivelyOpen: true,
      closedReason: null,
      hours: [],
      closures: [],
    });

    const payload = {
      autoScheduleEnabled: true,
      hours: [{ dayOfWeek: 'MONDAY' as const, enabled: true, openTime: '10:00', closeTime: '22:00' }],
    };
    service.updateSchedule(mockRestaurant.id, payload).subscribe((res) => {
      expect(res.hours.length).toBe(1);
    });
    const putReq = httpMock.expectOne(`${baseUrl}/${mockRestaurant.id}/schedule`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toEqual(payload);
    putReq.flush({
      restaurantId: mockRestaurant.id,
      autoScheduleEnabled: true,
      effectivelyOpen: true,
      closedReason: null,
      hours: payload.hours,
      closures: [],
    });
  });

  it('should add and delete scheduled restaurant closures', () => {
    const closurePayload = { startDate: '2026-12-24', endDate: '2026-12-26', reason: 'Recesso de Natal' };
    service.addClosure(mockRestaurant.id, closurePayload).subscribe((res) => {
      expect(res.id).toBe('clos-1');
    });
    const postReq = httpMock.expectOne(`${baseUrl}/${mockRestaurant.id}/closures`);
    expect(postReq.request.method).toBe('POST');
    postReq.flush({ id: 'clos-1', ...closurePayload });

    let deleted = false;
    service.deleteClosure(mockRestaurant.id, 'clos-1').subscribe(() => {
      deleted = true;
    });
    const delReq = httpMock.expectOne(`${baseUrl}/${mockRestaurant.id}/closures/clos-1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null);
    expect(deleted).toBe(true);
  });
});
