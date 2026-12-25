import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap, map, catchError, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MenuItemRequest, MenuItemResponse, MenuItemSizeDetail, MenuItemSizeStockUpdateRequest } from '../models';

@Injectable({
  providedIn: 'root',
})
export class MenuService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getMenuByRestaurant(restaurantId: string): Observable<MenuItemResponse[]> {
    return this.http.get<MenuItemResponse[]>(`${this.apiUrl}/restaurants/${restaurantId}/menu`);
  }

  /** Inclui os pratos pausados. Só para quem gerencia o restaurante. */
  getManagedMenu(restaurantId: string): Observable<MenuItemResponse[]> {
    return this.http.get<MenuItemResponse[]>(`${this.apiUrl}/restaurants/${restaurantId}/menu-items`);
  }

  getMenuItemById(id: string): Observable<MenuItemResponse> {
    return this.http.get<MenuItemResponse>(`${this.apiUrl}/menu-items/${id}`);
  }

  createMenuItem(restaurantId: string, dto: MenuItemRequest): Observable<MenuItemResponse> {
    return this.http.post<MenuItemResponse>(
      `${this.apiUrl}/restaurants/${restaurantId}/menu-items`,
      dto
    );
  }

  updateMenuItem(
    restaurantId: string,
    id: string,
    dto: MenuItemRequest
  ): Observable<MenuItemResponse> {
    return this.createMenuItem(restaurantId, dto).pipe(
      switchMap((created) =>
        this.deleteMenuItem(id).pipe(
          map(() => created),
          catchError(() => of(created))
        )
      )
    );
  }

  toggleAvailable(id: string): Observable<MenuItemResponse> {
    return this.http.patch<MenuItemResponse>(
      `${this.apiUrl}/menu-items/${id}/toggle-available`,
      {}
    );
  }

  deleteMenuItem(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/menu-items/${id}`);
  }

  uploadImage(id: string, file: File): Observable<MenuItemResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.patch<MenuItemResponse>(`${this.apiUrl}/menu-items/${id}/image`, formData);
  }

  deleteImage(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/menu-items/${id}/image`);
  }

  updateSizeStock(
    sizeId: string,
    payload: MenuItemSizeStockUpdateRequest
  ): Observable<MenuItemSizeDetail> {
    return this.http.patch<MenuItemSizeDetail>(
      `${this.apiUrl}/menu-items/sizes/${sizeId}/stock`,
      payload
    );
  }
}

