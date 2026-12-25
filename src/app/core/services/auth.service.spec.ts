import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

describe('AuthService (entrando na conta)', () => {
  let service: AuthService;
  let http: HttpTestingController;
  const loginUrl = `${environment.apiUrl}/auth/login`;
  const meUrl = `${environment.apiUrl}/users/me`;
  const credentials = { email: 'ana@exemplo.com', password: 'x' };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => localStorage.clear());

  it('só fica entrando entre a senha aceita e a chegada da conta', () => {
    service.login(credentials).subscribe();
    expect(service.isSigningIn()).toBe(false);
    http.expectOne(loginUrl).flush({ accessToken: 'a', refreshToken: 'r' });
    expect(service.isSigningIn()).toBe(true);
    http.expectOne(meUrl).flush({ id: '1', name: 'Ana', role: 'CLIENT' });
    expect(service.isSigningIn()).toBe(false);
  });

  it('não fica preso se a senha for recusada ou a conta falhar', () => {
    service.login(credentials).subscribe({ error: () => undefined });
    http.expectOne(loginUrl).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(service.isSigningIn()).toBe(false);

    service.login(credentials).subscribe();
    http.expectOne(loginUrl).flush({ accessToken: 'a', refreshToken: 'r' });
    http.expectOne(meUrl).flush({}, { status: 500, statusText: 'Error' });
    expect(service.isSigningIn()).toBe(false);
  });
});
