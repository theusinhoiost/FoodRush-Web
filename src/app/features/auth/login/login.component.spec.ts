import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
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
            currentUser: () => null,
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
      password: 'FoodRush@2026',
    });
  });

  it('should redirect to returnUrl after successful login when provided', () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: {
        snapshot: {
          queryParamMap: convertToParamMap({ returnUrl: '/restaurants/rest-001#checkout' }),
        },
      },
    });

    const router = TestBed.inject(Router);
    const navByUrlSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    const clientBtn = buttons.find((b) => b.textContent?.includes('cliente@foodrush.com'));
    clientBtn!.click();

    expect(navByUrlSpy).toHaveBeenCalledWith('/restaurants/rest-001#checkout');
  });

  it('should ignore unsafe external returnUrl and redirect to /restaurants', () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: {
        snapshot: {
          queryParamMap: convertToParamMap({ returnUrl: 'https://evil.example.com' }),
        },
      },
    });

    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    const clientBtn = buttons.find((b) => b.textContent?.includes('cliente@foodrush.com'));
    clientBtn!.click();

    expect(navSpy).toHaveBeenCalledWith(['/restaurants']);
  });
});
