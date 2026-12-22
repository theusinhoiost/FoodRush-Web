import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideCheckCircle2, lucideMail, lucideShieldCheck } from '@ng-icons/lucide';
import { ForgotPasswordComponent } from './forgot-password.component';
import { environment } from '../../../../environments/environment';

describe('ForgotPasswordComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideIcons({ lucideShieldCheck, lucideCheckCircle2, lucideArrowLeft, lucideMail }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should request OTP code and transition to verify step', () => {
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    const component = fixture.componentInstance as any;
    fixture.detectChanges();

    component.requestForm.setValue({ identifier: 'cliente@foodrush.com' });
    component.onRequestCode();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/forgot-password`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ identifier: 'cliente@foodrush.com', channel: 'EMAIL' });
    req.flush({ message: 'Código enviado por e-mail!' });

    expect(component.step()).toBe('verify');
    expect(component.infoMessage()).toBe('Código enviado por e-mail!');
  });

  it('should show error when new passwords do not match', () => {
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    const component = fixture.componentInstance as any;
    fixture.detectChanges();

    component.activeIdentifier.set('cliente@foodrush.com');
    component.step.set('verify');
    component.resetForm.setValue({
      code: '123456',
      newPassword: 'NovaSenha@2026',
      confirmPassword: 'OutraSenha@2026',
    });

    component.onResetPassword();
    expect(component.errorMessage()).toBe('As senhas digitadas não conferem.');
  });

  it('should handle ProblemDetail error on invalid OTP and succeed on valid OTP', () => {
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    const component = fixture.componentInstance as any;
    fixture.detectChanges();

    component.activeIdentifier.set('cliente@foodrush.com');
    component.step.set('verify');
    component.resetForm.setValue({
      code: '000000',
      newPassword: 'NovaSenha@2026',
      confirmPassword: 'NovaSenha@2026',
    });

    component.onResetPassword();
    const errReq = httpMock.expectOne(`${environment.apiUrl}/auth/reset-password`);
    errReq.flush(
      { detail: 'Código inválido. Verifique os 6 dígitos recebidos no WhatsApp.' },
      { status: 422, statusText: 'Unprocessable Entity' }
    );
    expect(component.errorMessage()).toContain('Código inválido');
    expect(component.step()).toBe('verify');

    component.resetForm.patchValue({ code: '123456' });
    component.onResetPassword();
    const okReq = httpMock.expectOne(`${environment.apiUrl}/auth/reset-password`);
    okReq.flush({ message: 'Senha redefinida com sucesso!' });

    expect(component.step()).toBe('done');
    expect(component.infoMessage()).toBe('Senha redefinida com sucesso!');
  });
});
