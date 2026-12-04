import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { provideIcons } from '@ng-icons/core';
import {
  lucideBike,
  lucideChefHat,
  lucideFlame,
  lucidePizza,
  lucideShieldCheck,
  lucideShoppingBag,
  lucideZap,
} from '@ng-icons/lucide';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/services/auth.service';

describe('LoginComponent', () => {
  let loginSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    loginSpy = vi.fn(() => of({ token: 'fake-jwt', user: null }));

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([{ path: 'restaurants', children: [] }]),
        provideIcons({
          lucideBike,
          lucideChefHat,
          lucideFlame,
          lucidePizza,
          lucideShieldCheck,
          lucideShoppingBag,
          lucideZap,
        }),
        {
          provide: AuthService,
          useValue: {
            login: loginSpy,
          },
        },
      ],
    }).compileComponents();
  });

  it('should render both seeded restaurant owner quick-login buttons including pizzaria@foodrush.com', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Hamburgueria');
    expect(text).toContain('restaurante@foodrush.com');
    expect(text).toContain('Pizzaria');
    expect(text).toContain('pizzaria@foodrush.com');
  });

  it('should authenticate with pizzaria@foodrush.com when its quick-login button is clicked', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    const pizzaBtn = buttons.find((b) => b.textContent?.includes('pizzaria@foodrush.com'));
    expect(pizzaBtn).toBeTruthy();

    pizzaBtn!.click();

    expect(loginSpy).toHaveBeenCalledWith({
      email: 'pizzaria@foodrush.com',
      password: '123456',
    });
  });
});
