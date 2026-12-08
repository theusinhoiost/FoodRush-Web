import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminService } from './admin.service';
import { OrderService } from './order.service';
import { RestaurantService } from './restaurant.service';
import { environment } from '../../../environments/environment';

describe('Paginated API Services (Pageable)', () => {
  let adminService: AdminService;
  let orderService: OrderService;
  let restaurantService: RestaurantService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AdminService,
        OrderService,
        RestaurantService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    adminService = TestBed.inject(AdminService);
    orderService = TestBed.inject(OrderService);
    restaurantService = TestBed.inject(RestaurantService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch paginated admin restaurants and users with role filter', () => {
    adminService.getRestaurantsPaged(1, 20).subscribe((page) => {
      expect(page.page).toBe(1);
      expect(page.totalElements).toBe(25);
    });
    const restReq = httpMock.expectOne(`${environment.apiUrl}/admin/restaurants/paged?page=1&size=20`);
    expect(restReq.request.method).toBe('GET');
    restReq.flush({ content: [], page: 1, size: 20, totalElements: 25, totalPages: 2, first: false, last: true });

    adminService.getUsersPaged(0, 15, 'CLIENT').subscribe((page) => {
      expect(page.size).toBe(15);
    });
    const userReq = httpMock.expectOne(`${environment.apiUrl}/admin/users/paged?page=0&size=15&role=CLIENT`);
    expect(userReq.request.method).toBe('GET');
    userReq.flush({ content: [], page: 0, size: 15, totalElements: 10, totalPages: 1, first: true, last: true });
  });

  it('should fetch paginated orders and restaurants', () => {
    orderService.getOrdersByCustomerPaged('cust-1', 0, 10).subscribe((page) => {
      expect(page.totalElements).toBe(3);
    });
    const custReq = httpMock.expectOne(`${environment.apiUrl}/orders/customer/cust-1/paged?page=0&size=10`);
    custReq.flush({ content: [], page: 0, size: 10, totalElements: 3, totalPages: 1, first: true, last: true });

    orderService.getOrdersByRestaurantPaged('rest-1', 'PAID', 2, 20).subscribe((page) => {
      expect(page.page).toBe(2);
    });
    const kdsReq = httpMock.expectOne(
      `${environment.apiUrl}/orders/restaurant/rest-1/paged?status=PAID&page=2&size=20`
    );
    kdsReq.flush({ content: [], page: 2, size: 20, totalElements: 50, totalPages: 3, first: false, last: true });

    restaurantService.findAllPaged(0, 20).subscribe((page) => {
      expect(page.first).toBe(true);
    });
    const allRestReq = httpMock.expectOne(`${environment.apiUrl}/restaurants/paged?page=0&size=20`);
    allRestReq.flush({ content: [], page: 0, size: 20, totalElements: 2, totalPages: 1, first: true, last: true });
  });
});
