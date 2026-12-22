import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { NavbarComponent } from './layout/navbar/navbar.component';
import { NotificationToastsComponent } from './shared/notification-toasts/notification-toasts.component';
import { DemoModeNoticeService } from './core/services/demo-mode-notice.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, NotificationToastsComponent, NgIcon],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  protected readonly demoNotice = inject(DemoModeNoticeService);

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
