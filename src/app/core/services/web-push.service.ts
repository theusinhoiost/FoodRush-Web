import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface VapidPublicKeyResponse {
  enabled: boolean;
  publicKey: string;
}

@Injectable({
  providedIn: 'root',
})
export class WebPushService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly baseUrl = `${environment.apiUrl}/notifications/push`;

  readonly isSupported = signal<boolean>(
    this.isBrowser && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  );
  readonly isEnabledOnServer = signal<boolean>(false);
  readonly isSubscribed = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);
  readonly feedback = signal<string | null>(null);

  private vapidPublicKey = '';

  async refreshStatus(): Promise<void> {
    if (!this.isBrowser || !this.isSupported()) {
      return;
    }

    try {
      const config = await firstValueFrom(
        this.http.get<VapidPublicKeyResponse>(`${this.baseUrl}/vapid-public-key`)
      );
      this.isEnabledOnServer.set(Boolean(config?.enabled && config?.publicKey));
      this.vapidPublicKey = config?.publicKey ?? '';

      const registration = await navigator.serviceWorker.getRegistration('/sw.js');
      if (registration) {
        const existing = await registration.pushManager.getSubscription();
        this.isSubscribed.set(!!existing);
      } else {
        this.isSubscribed.set(false);
      }
    } catch {
      this.isEnabledOnServer.set(false);
    }
  }

  async subscribe(): Promise<boolean> {
    if (!this.isBrowser || !this.isSupported()) {
      this.feedback.set('Este navegador não suporta notificações Web Push.');
      return false;
    }

    this.isLoading.set(true);
    this.feedback.set(null);

    try {
      if (!this.vapidPublicKey) {
        await this.refreshStatus();
      }
      if (!this.isEnabledOnServer() || !this.vapidPublicKey) {
        this.feedback.set('Web Push ainda não foi habilitado no servidor (chaves VAPID pendentes).');
        return false;
      }

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        this.feedback.set('Permissão de notificações negada no navegador.');
        return false;
      }

      const registration = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(this.vapidPublicKey),
      });

      const json = subscription.toJSON();
      const p256dh = json.keys?.['p256dh'] ?? '';
      const auth = json.keys?.['auth'] ?? '';

      await firstValueFrom(
        this.http.post<void>(`${this.baseUrl}/subscribe`, {
          endpoint: subscription.endpoint,
          p256dh,
          auth,
          userAgent: navigator.userAgent,
        })
      );

      this.isSubscribed.set(true);
      this.feedback.set('Alertas no dispositivo ativados!');
      return true;
    } catch {
      this.feedback.set('Não foi possível ativar notificações neste dispositivo.');
      return false;
    } finally {
      this.isLoading.set(false);
    }
  }

  async unsubscribe(): Promise<boolean> {
    if (!this.isBrowser || !this.isSupported()) {
      return false;
    }

    this.isLoading.set(true);
    this.feedback.set(null);

    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw.js');
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        const endpoint = subscription.endpoint;
        await subscription.unsubscribe();
        await firstValueFrom(
          this.http.delete<void>(`${this.baseUrl}/unsubscribe`, {
            params: { endpoint },
          })
        );
      }
      this.isSubscribed.set(false);
      this.feedback.set('Alertas no dispositivo desativados.');
      return true;
    } catch {
      this.feedback.set('Não foi possível desativar as notificações.');
      return false;
    } finally {
      this.isLoading.set(false);
    }
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const buffer = new ArrayBuffer(rawData.length);
    const outputArray = new Uint8Array(buffer);
    for (let i = 0; i < rawData.length; i++) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
}
