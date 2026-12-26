import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, convertToParamMap } from '@angular/router';
import { buildAppUrl } from '../../features/app-return/mercado-pago-return.component';
import { mpAppReturnGuard } from './mp-app-return.guard';

const run = (queryParams: Record<string, string>) =>
  TestBed.runInInjectionContext(() =>
    mpAppReturnGuard(
      { queryParams, queryParamMap: convertToParamMap(queryParams) } as unknown as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot
    )
  );

describe('retorno do Mercado Pago para o app', () => {
  it('só desvia as conexões que começaram no app', () => {
    expect(run({})).toBe(true);
    expect(run({ code: 'TG-1', state: 'abc' })).toBe(true);
    expect((run({ code: 'TG-1', state: 'app.abc' }) as UrlTree).toString()).toBe(
      '/app/mercado-pago?code=TG-1&state=app.abc'
    );
  });

  it('monta o link do app com ou sem o código', () => {
    expect(buildAppUrl({ code: 'TG 1&x', state: 'app.abc' })).toBe(
      'foodrush://mercado-pago?code=TG+1%26x&state=app.abc'
    );
    expect(buildAppUrl({ state: 'app.abc' })).toBe('foodrush://mercado-pago?state=app.abc');
  });
});
