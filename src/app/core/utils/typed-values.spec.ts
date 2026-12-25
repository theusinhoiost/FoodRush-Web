import { ApplicationRef } from '@angular/core';
import { keepTypedValues } from './typed-values';

describe('keepTypedValues', () => {
  const appRef = { whenStable: () => Promise.resolve() } as ApplicationRef;
  const field = (id: string) => document.getElementById(id) as HTMLInputElement;

  beforeEach(() => {
    document.body.innerHTML = `
      <input id="email" formControlName="email" />
      <input id="fee" formControlName="fee" value="5,00" />
      <input id="terms" type="checkbox" formControlName="terms" />
      <input id="busca" />`;
  });

  afterEach(() => (document.body.innerHTML = ''));

  it('devolve o que foi digitado antes e durante o carregamento e avisa o formulário', async () => {
    field('email').value = 'ana@exemplo.com';
    field('terms').checked = true;
    const restore = keepTypedValues(document);
    field('fee').value = '7';
    field('fee').dispatchEvent(new Event('input', { bubbles: true }));

    field('email').value = '';
    field('terms').checked = false;
    field('fee').value = '5,00';
    const notified: string[] = [];
    const log = (e: Event) => notified.push(`${(e.target as HTMLElement).id}:${e.type}`);
    ['email', 'fee', 'terms'].forEach((id) => {
      field(id).addEventListener('input', log);
      field(id).addEventListener('change', log);
    });
    await restore(appRef);

    expect(field('email').value).toBe('ana@exemplo.com');
    expect(field('fee').value).toBe('7');
    expect(field('terms').checked).toBe(true);
    expect(notified.sort()).toEqual(['email:input', 'fee:input', 'terms:change']);
  });

  it('não mexe em campo intocado, já atualizado pela tela ou fora de formulário', async () => {
    field('fee').value = '7';
    field('busca').value = 'pizza';
    const restore = keepTypedValues(document);
    field('fee').value = '7,00';
    field('busca').value = '';
    await restore(appRef);

    expect(field('email').value).toBe('');
    expect(field('fee').value).toBe('7,00');
    expect(field('busca').value).toBe('');
  });
});
