import { Component, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

/** Indicador de carregamento padrão do site: anel na cor primária com a chama do logo. */
@Component({
  selector: 'app-spinner',
  imports: [NgIcon],
  host: { class: 'block', role: 'status' },
  template: `
    <div class="flex flex-col items-center justify-center gap-3 px-4 py-10 text-center">
      <div class="relative flex h-14 w-14 items-center justify-center" aria-hidden="true">
        <span
          class="absolute inset-0 rounded-full border-4 border-primary/15 border-t-primary animate-spin motion-reduce:animate-none"
        ></span>
        <ng-icon name="lucideFlame" class="text-2xl text-primary animate-pulse motion-reduce:animate-none" />
      </div>
      <p class="text-sm font-medium text-muted-foreground">{{ message() }}</p>
    </div>
  `,
})
export class SpinnerComponent {
  readonly message = input('Carregando...');
}
