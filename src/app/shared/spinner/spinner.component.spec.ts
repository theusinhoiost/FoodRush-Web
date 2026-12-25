import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { lucideFlame } from '@ng-icons/lucide';
import { SpinnerComponent } from './spinner.component';

describe('SpinnerComponent', () => {
  it('should announce the loading message to screen readers', () => {
    TestBed.configureTestingModule({ imports: [SpinnerComponent], providers: [provideIcons({ lucideFlame })] });
    const fixture = TestBed.createComponent(SpinnerComponent);
    fixture.componentRef.setInput('message', 'Carregando pedidos...');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('role')).toBe('status');
    expect(host.textContent).toContain('Carregando pedidos...');
  });
});
