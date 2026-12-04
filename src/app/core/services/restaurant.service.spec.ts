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
});
