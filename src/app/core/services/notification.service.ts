import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { NotificationEvent } from '../models';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly authService = inject(AuthService);

  private readonly _notifications = signal<NotificationEvent[]>([]);
  private readonly _activeToasts = signal<NotificationEvent[]>([]);
  private readonly _isConnected = signal(false);
  private readonly _lastEvent = signal<NotificationEvent | null>(null);

  readonly notifications = this._notifications.asReadonly();
  readonly activeToasts = this._activeToasts.asReadonly();
  readonly isConnected = this._isConnected.asReadonly();
  readonly lastEvent = this._lastEvent.asReadonly();

  readonly unreadCount = computed(
    () => this._notifications().filter((n) => !n.read).length
  );

  private abortController: AbortController | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;

  constructor() {
    if (this.isBrowser) {
      effect(() => {
        const authenticated = this.authService.isAuthenticated();
        const userId = this.authService.currentUser()?.id;
        if (authenticated && userId) {
          this.connect();
        } else {
          this.disconnect();
          this._notifications.set([]);
          this._activeToasts.set([]);
          this._lastEvent.set(null);
        }
      });
    }
  }

  connect(): void {
    if (!this.isBrowser) return;
    const token = this.authService.accessToken();
    if (!token) return;

    // Avoid duplicate active stream
    if (this.abortController) return;

    this.clearReconnectTimer();
    const controller = new AbortController();
    this.abortController = controller;

    void this.openSseStream(token, controller);
  }

  disconnect(): void {
    this.clearReconnectTimer();
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this._isConnected.set(false);
    this.reconnectAttempts = 0;
  }

  pushEvent(event: NotificationEvent): void {
    const normalized: NotificationEvent = { ...event, read: false };

    // Deduplicate by event ID
    this._notifications.update((list) => {
      if (list.some((item) => item.id === normalized.id)) return list;
      return [normalized, ...list].slice(0, 30);
    });

    this._lastEvent.set(normalized);

    this._activeToasts.update((toasts) => {
      if (toasts.some((t) => t.id === normalized.id)) return toasts;
      return [normalized, ...toasts].slice(0, 4);
    });

    if (normalized.type === 'NEW_PAID_ORDER') {
      this.playNotificationChime();
    }

    if (this.isBrowser) {
      setTimeout(() => this.dismissToast(normalized.id), 6500);
    }
  }

  markAsRead(id: string): void {
    this._notifications.update((list) =>
      list.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }

  markAllAsRead(): void {
    this._notifications.update((list) => list.map((n) => ({ ...n, read: true })));
  }

  dismissToast(id: string): void {
    this._activeToasts.update((toasts) => toasts.filter((t) => t.id !== id));
  }

  clearAll(): void {
    this._notifications.set([]);
    this._activeToasts.set([]);
  }

  private async openSseStream(token: string, controller: AbortController): Promise<void> {
    try {
      const response = await fetch(`${environment.apiUrl}/notifications/stream`, {
        method: 'GET',
        headers: {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`SSE HTTP ${response.status}`);
      }

      this._isConnected.set(true);
      this.reconnectAttempts = 0;

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (!controller.signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() ?? '';

        for (const chunk of chunks) {
          this.parseSseChunk(chunk);
        }
      }

      if (buffer.trim()) {
        this.parseSseChunk(buffer);
      }
    } catch {
      // Ignored when aborted intentionally; otherwise schedules reconnect below
    } finally {
      if (this.abortController === controller) {
        this.abortController = null;
      }
      this._isConnected.set(false);

      if (!controller.signal.aborted && this.authService.isAuthenticated()) {
        this.scheduleReconnect();
      }
    }
  }

  private parseSseChunk(rawChunk: string): void {
    const lines = rawChunk.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (!line || line.startsWith(':')) continue;
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (eventName !== 'notification' || dataLines.length === 0) {
      return;
    }

    try {
      const parsed = JSON.parse(dataLines.join('\n')) as NotificationEvent;
      if (parsed?.id && parsed?.title) {
        this.pushEvent(parsed);
      }
    } catch {
      // Ignore malformed SSE JSON payload
    }
  }

  private scheduleReconnect(): void {
    this.clearReconnectTimer();
    const delayMs = Math.min(15000, 3000 * Math.pow(1.5, this.reconnectAttempts));
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      if (this.authService.isAuthenticated()) {
        this.connect();
      }
    }, delayMs);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private playNotificationChime(): void {
    if (!this.isBrowser || typeof AudioContext === 'undefined') return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      // Browser autoplay policy may block audio before user gesture
    }
  }
}
