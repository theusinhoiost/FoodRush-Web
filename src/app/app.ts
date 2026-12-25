import { Component, computed, inject, OnInit } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { NavbarComponent } from './layout/navbar/navbar.component';
import { NotificationToastsComponent } from './shared/notification-toasts/notification-toasts.component';
import { AuthService } from './core/services/auth.service';
import { SpinnerComponent } from './shared/spinner/spinner.component';
import { DemoModeNoticeService } from './core/services/demo-mode-notice.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, NotificationToastsComponent, NgIcon, SpinnerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  protected readonly demoNotice = inject(DemoModeNoticeService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  /** Cobre a tela desde a senha aceita até a página da conta abrir. */
  protected readonly isEntering = computed(() => {
    const isNavigating = this.router.currentNavigation() !== null;
    return (
      this.authService.isSigningIn() ||
      (isNavigating && this.authService.isAuthenticated() && this.router.url.startsWith('/login'))
    );
  });

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      const ref = new URLSearchParams(window.location.search).get('ref');
      if (ref && ref.trim().length > 0) {
        try {
          window.localStorage.setItem('foodrush_ref_code', ref.trim().toUpperCase());
        } catch {
          // Ignore storage quota/privacy errors
        }
      }
    }
  }
}
