import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './layout/navbar/navbar.component';
import { NotificationToastsComponent } from './shared/notification-toasts/notification-toasts.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, NotificationToastsComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
