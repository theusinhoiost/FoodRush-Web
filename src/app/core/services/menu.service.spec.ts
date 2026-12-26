import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MenuService } from './menu.service';
import { environment } from '../../../environments/environment';

describe('MenuService', () => {
  it('edita o prato no lugar, sem criar outro nem apagar o original', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const dto = { name: 'Lasanha', basePrice: 32 };
    TestBed.inject(MenuService).updateMenuItem('m1', dto).subscribe();

    const req = http.expectOne(`${environment.apiUrl}/menu-items/m1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(dto);
    req.flush({ id: 'm1' });
    http.verify();
  });
});
