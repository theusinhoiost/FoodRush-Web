export type MenuCategory = 'MAIN' | 'PIZZA' | 'SIDE' | 'DRINK' | 'DESSERT' | 'COMBO';
export type PizzaPricingRule = 'HIGHEST_PRICE' | 'AVERAGE_PRICE';
export type ComplementGroupType = 'STANDARD' | 'FLAVOR' | 'CRUST';

export interface ComplementItemRequest {
  /** ID do que já existe, ao editar um prato. Sem ele, a API cria outro. */
  id?: string;
  name: string;
  price: number;
  available?: boolean;
}

export interface ComplementGroupRequest {
  /** ID do que já existe, ao editar um prato. Sem ele, a API cria outro. */
  id?: string;
  name: string;
  required?: boolean;
  minQuantity?: number;
  maxQuantity: number;
  groupType?: ComplementGroupType;
  items?: ComplementItemRequest[];
}

export interface MenuItemSizeRequest {
  /** ID do que já existe, ao editar um prato. Sem ele, a API cria outro. */
  id?: string;
  name: string;
  price: number;
  /** Obrigatório em tamanhos novos. Ao editar, omitir mantém o estoque atual. */
  stockQuantity?: number;
  initialStock?: number;
  lowStockAlertPercent?: number;
  maxFlavors?: number;
  slices?: number | null;
  available?: boolean;
}

export interface MenuItemSizeStockUpdateRequest {
  stockQuantity: number;
  initialStock?: number;
  lowStockAlertPercent?: number;
}

export interface MenuItemRequest {
  name: string;
  description?: string;
  basePrice: number;
  available?: boolean;
  category?: MenuCategory;
  pizzaPricingRule?: PizzaPricingRule;
  alcoholic?: boolean;
  sizes?: MenuItemSizeRequest[];
  complementGroups?: ComplementGroupRequest[];
}

export interface ComplementItemDetail {
  id: string;
  name: string;
  price: number;
  available: boolean;
}

export interface ComplementGroupDetail {
  id: string;
  name: string;
  required: boolean;
  minQuantity: number;
  maxQuantity: number;
  groupType?: ComplementGroupType;
  items: ComplementItemDetail[];
}

export interface MenuItemSizeDetail {
  id: string;
  name: string;
  price: number;
  stockQuantity: number;
  initialStock?: number;
  lowStockAlertPercent?: number;
  stockPercent?: number;
  lowStock?: boolean;
  maxFlavors?: number;
  slices?: number | null;
  available: boolean;
}

export interface MenuItemResponse {
  id: string;
  restaurantId: string;
  name: string;
  description?: string;
  basePrice: number;
  available: boolean;
  category?: MenuCategory;
  pizzaPricingRule?: PizzaPricingRule;
  alcoholic?: boolean;
  sizes: MenuItemSizeDetail[];
  complementGroups: ComplementGroupDetail[];
  imageUrl?: string | null;
}

