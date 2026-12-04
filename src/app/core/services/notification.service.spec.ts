import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID, signal } from '@angular/core';
import { NotificationService } from './notification.service';
import { AuthService } from './auth.service';
import { NotificationEvent } from '../models';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        NotificationService,
        { provide: PLATFORM_ID, useValue: 'server' },
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: signal(false),
            currentUser: signal(null),
            accessToken: signal(null),
          },
        },
      ],
    });
    service = TestBed.inject(NotificationService);
  });

  const sampleEvent: NotificationEvent = {
    id: 'notif-1',
    type: 'ORDER_STATUS_CHANGED',
    audience: 'CLIENT',
    orderId: 'ord-001',
    restaurantId: 'rest-001',
    customerId: 'user-001',
    previousStatus: 'PAID',
    newStatus: 'PREPARING',
    title: 'Seu pedido está sendo preparado',
    message: 'A cozinha já está preparando o pedido #ord-001.',
    occurredAt: new Date().toISOString(),
  };

  it('should push notification, deduplicate by id, and track unread count', () => {
    service.pushEvent(sampleEvent);
    service.pushEvent(sampleEvent); // duplicate ignored

    expect(service.notifications().length).toBe(1);
    expect(service.unreadCount()).toBe(1);
    expect(service.activeToasts().length).toBe(1);
    expect(service.lastEvent()?.id).toBe('notif-1');
  });

  it('should mark individual and all notifications as read', () => {
    service.pushEvent(sampleEvent);
    service.pushEvent({ ...sampleEvent, id: 'notif-2', title: 'Pedido pronto' });
    expect(service.unreadCount()).toBe(2);

    service.markAsRead('notif-1');
    expect(service.unreadCount()).toBe(1);

    service.markAllAsRead();
    expect(service.unreadCount()).toBe(0);
  });

  it('should dismiss toast and clear all notifications', () => {
    service.pushEvent(sampleEvent);
    service.dismissToast('notif-1');
    expect(service.activeToasts().length).toBe(0);
    expect(service.notifications().length).toBe(1);

    service.clearAll();
    expect(service.notifications().length).toBe(0);
  });
});
