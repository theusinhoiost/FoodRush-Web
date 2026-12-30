import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import * as lucide from '@ng-icons/lucide';
import { provideIcons } from '@ng-icons/core';
import { vi } from 'vitest';
import { NavbarComponent } from './navbar.component';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { NotificationService } from '../../core/services/notification.service';
import { WebPushService } from '../../core/services/web-push.service';

describe('NavbarComponent (painel de notificações)', () => {
  const unread = signal(1);
  const role = signal<string | null>('COURIER');
  const profileLoaded = signal(true);

  function render() {
    unread.set(1);
    TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [
        provideRouter([]),
        provideIcons(lucide as unknown as Record<string, string>),
        { provide: AuthService, useValue: {
            isAuthenticated: () => role() !== null,
            currentUser: () => (role() && profileLoaded() ? { name: 'Lucas', role: role() } : null),
          } },
        { provide: CartService, useValue: { itemCount: () => 0, totalItems: () => 0, total: () => 0, subtotal: () => 0 } },
        {
          provide: NotificationService,
          useValue: {
            unreadCount: unread,
            isConnected: () => true,
            notifications: () => [],
            markAllAsRead: () => unread.set(0),
          },
        },
        {
          provide: WebPushService,
          useValue: { refreshStatus: vi.fn(), isSupported: () => false, feedback: () => null },
        },
      ],
    });
    const fixture = TestBed.createComponent(NavbarComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    const bell = fixture.nativeElement.querySelector('[aria-label="Notificações"]') as HTMLButtonElement;
    bell.click();
    fixture.detectChanges();
    const panel = () => fixture.nativeElement.querySelector('#notification-panel') as HTMLElement | null;
    expect(panel()).not.toBeNull();
    expect(bell.getAttribute('aria-expanded')).toBe('true');
    return { fixture, bell, panel };
  }

  it('fecha com Esc e devolve o foco ao sino', () => {
    const { fixture, bell, panel } = render();
    panel()!.querySelector('button')!.focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(bell);
    expect(bell.getAttribute('aria-expanded')).toBe('false');
  });

  it('fecha ao clicar fora sem roubar o foco de outro campo', () => {
    const { fixture, panel } = render();
    const outside = document.body.appendChild(document.createElement('input'));
    outside.focus();
    outside.click();
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('continua aberto ao usar um botão do próprio painel', () => {
    const { fixture, panel } = render();
    panel()!.querySelector('button')!.click();
    fixture.detectChanges();
    expect(unread()).toBe(0);
    expect(panel()).not.toBeNull();
  });

  it('cada perfil tem um menu curto, com a tela de trabalho primeiro', () => {
    const { fixture } = render();
    const menu = () =>
      [...fixture.nativeElement.querySelectorAll('nav a')].map((a) => (a as HTMLElement).textContent!.trim());
    const expected: [string | null, string[]][] = [
      ['COURIER', ['Entregas', 'Restaurantes', 'Meus Pedidos']],
      ['CLIENT', ['Restaurantes', 'Meus Pedidos', 'Indique']],
      ['RESTAURANT', ['Painel KDS', 'Clientes sumidos', 'Restaurantes']],
      ['ADMIN', ['Superadmin', 'Painel KDS', 'Clientes sumidos', 'Restaurantes']],
      [null, ['Restaurantes', 'Planos', 'Indique', 'Seja Parceiro']],
    ];
    for (const [profile, links] of expected) {
      role.set(profile);
      fixture.detectChanges();
      expect(menu()).toEqual(links);
      expect(fixture.nativeElement.querySelector('a[title="Meu Perfil"]') !== null).toBe(profile !== null);
    }
    role.set('COURIER');
  });

  it('logo após o login espera o perfil antes de mostrar as abas dele', () => {
    const { fixture } = render();
    const el = fixture.nativeElement as HTMLElement;
    profileLoaded.set(false);
    fixture.detectChanges();
    expect([...el.querySelectorAll('nav a')].map((a) => a.textContent!.trim())).toEqual(['Restaurantes']);
    expect(el.textContent).not.toContain('Parceiro');
    expect(el.textContent).not.toContain('CLIENT');

    profileLoaded.set(true);
    fixture.detectChanges();
    expect(el.querySelector('nav a')!.textContent).toContain('Entregas');
  });

  it('o carrinho leva à sacola do restaurante dos itens, mesmo vindo de outro restaurante', async () => {
    const { fixture } = render();
    const component = fixture.componentInstance as any;
    component.cartService.restaurantId = () => 'r1';
    const router = { url: '/restaurants/r2', navigateByUrl: vi.fn(), navigate: vi.fn() };
    component.router = router;

    await component.openCart();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/restaurants', { skipLocationChange: true });
    expect(router.navigate).toHaveBeenCalledWith(['/restaurants/r1'], { fragment: 'checkout' });

    router.navigate.mockClear();
    router.url = '/restaurants/r1#checkout';
    const checkout = document.body.appendChild(document.createElement('div'));
    checkout.id = 'checkout';
    checkout.scrollIntoView = vi.fn();
    await component.openCart();
    expect(checkout.scrollIntoView).toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    checkout.remove();
  });
});
