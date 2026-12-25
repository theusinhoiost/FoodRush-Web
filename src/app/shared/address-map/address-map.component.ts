import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/** Metade da altura e da largura da área exibida, em graus (cerca de 300 m). */
const HALF_SPAN = 0.003;

/** Mapa do OpenStreetMap com um marcador, sem biblioteca adicional. */
@Component({
  selector: 'app-address-map',
  host: { class: 'block' },
  template: `
    <iframe
      [src]="src()"
      title="Mapa do endereço"
      class="h-56 w-full rounded-lg border border-border"
      loading="lazy"
      referrerpolicy="strict-origin-when-cross-origin"
      data-testid="address-map"
    ></iframe>
  `,
})
export class AddressMapComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly latitude = input.required<number>();
  readonly longitude = input.required<number>();

  // Seguro: o domínio é fixo e as coordenadas passam por Number()
  protected readonly src = computed(() => {
    const lat = Number(this.latitude());
    const lon = Number(this.longitude());
    const bbox = [lon - HALF_SPAN, lat - HALF_SPAN, lon + HALF_SPAN, lat + HALF_SPAN]
      .map((value) => value.toFixed(6))
      .join(',');
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}` +
        `&layer=mapnik&marker=${encodeURIComponent(`${lat},${lon}`)}`
    );
  });
}
