import { Component, inject } from '@angular/core';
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
export class App {
  protected readonly demoNotice = inject(DemoModeNoticeService);
}
