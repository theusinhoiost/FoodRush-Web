import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { OrderCreateRequest } from '../models';

interface CheckoutAttempt {
  key: string;
  fingerprint: string;
}

const STORAGE_KEY = 'foodrush_checkout_attempt';

/**
 * Keeps one idempotency key per order the customer is trying to place. Retrying the same order
 * (double click, lost connection, page reload) reuses the key, so the API does not create it twice.
 */
@Injectable({
  providedIn: 'root',
})
export class CheckoutAttemptService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private attempt: CheckoutAttempt | null = this.load();

  keyFor(order: OrderCreateRequest): string {
    const fingerprint = JSON.stringify(order);
    if (this.attempt?.fingerprint !== fingerprint) {
      this.attempt = { key: this.newKey(), fingerprint };
      this.save();
    }
    return this.attempt.key;
  }

  /** Call once the order is placed, so an identical new order gets its own key. */
  complete(): void {
    this.attempt = null;
    this.save();
  }

  private newKey(): string {
    // randomUUID only exists in secure contexts (HTTPS or localhost)
    return (
      globalThis.crypto?.randomUUID?.() ??
      `${Date.now()}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`
    );
  }

  private load(): CheckoutAttempt | null {
    if (!this.isBrowser) return null;
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as CheckoutAttempt | null;
    } catch {
      return null;
    }
  }

  private save(): void {
    if (!this.isBrowser) return;
    if (this.attempt) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.attempt));
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }
}
