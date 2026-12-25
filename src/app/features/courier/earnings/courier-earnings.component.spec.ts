import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { CourierEarningsComponent } from './courier-earnings.component';
import { CourierService } from '../../../core/services/courier.service';

describe('CourierEarningsComponent', () => {
  const item = (orderId: string) => ({
    orderId,
    deliveredAt: '2026-12-16T15:00:00Z',
    restaurantName: `Loja ${orderId}`,
    neighborhood: 'Centro',
    deliveryFee: 8.5,
    demo: false,
  });
  const earnings = {
    today: { deliveries: 1, fees: 8.5 },
    week: { deliveries: 3, fees: 25 },
    month: { deliveries: 9, fees: 80 },
    demo: false,
  };
  const api = { getEarnings: vi.fn(), getHistory: vi.fn() };

  function render() {
    TestBed.configureTestingModule({
      imports: [CourierEarningsComponent],
      providers: [{ provide: CourierService, useValue: api }],
    });
    const fixture = TestBed.createComponent(CourierEarningsComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    vi.resetAllMocks();
    api.getEarnings.mockReturnValue(of(earnings));
    api.getHistory.mockReturnValue(of({ content: [item('a')], last: true }));
  });

  it('mostra os totais e carrega mais histórico sem repetir entregas', () => {
    api.getHistory.mockReturnValueOnce(of({ content: [item('a'), item('b')], last: false }));
    const fixture = render();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('1 entrega');
    expect(el.textContent).toContain('9 entregas');
    expect(el.textContent).not.toContain('demonstração');

    api.getHistory.mockReturnValueOnce(of({ content: [item('b'), item('c')], last: true }));
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Carregar mais'))!.click();
    fixture.detectChanges();
    expect(api.getHistory).toHaveBeenLastCalledWith(1);
    expect(el.textContent!.match(/Loja \w/g)).toEqual(['Loja a', 'Loja b', 'Loja c']);
    expect(el.textContent).not.toContain('Carregar mais');
  });

  it('identifica os dados de exemplo da conta demo', () => {
    api.getEarnings.mockReturnValue(of({ ...earnings, demo: true }));
    expect(render().nativeElement.querySelector('[data-testid="demo-data"]').textContent).toContain('Dados de demonstração');
  });

  it('permite tentar de novo após um erro', () => {
    api.getEarnings.mockReturnValueOnce(throwError(() => new Error('offline')));
    const fixture = render();
    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain('Não foi possível carregar seus ganhos');
    alert.querySelector('button')!.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Esta semana');
  });
});
