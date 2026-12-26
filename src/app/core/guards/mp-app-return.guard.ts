import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

/**
 * O Mercado Pago volta sempre para /profile. Quando a conexão começou no app, a API marca o `state`
 * com "app." e o retorno é entregue a ele, sem exigir login no navegador.
 */
export const mpAppReturnGuard: CanActivateFn = (route) =>
  !route.queryParamMap.get('state')?.startsWith('app.') ||
  inject(Router).createUrlTree(['/app/mercado-pago'], { queryParams: route.queryParams });
