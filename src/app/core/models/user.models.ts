import { AddressRequest, AddressResponse } from './address.models';

export type UserRole = 'CLIENT' | 'RESTAURANT' | 'COURIER' | 'ADMIN';

/** Nome do perfil para exibir na tela; o código da API nunca deve aparecer para o usuário. */
export const USER_ROLE_LABELS: Record<UserRole, string> = {
  CLIENT: 'Cliente',
  RESTAURANT: 'Restaurante',
  COURIER: 'Entregador',
  ADMIN: 'Administrador',
};

export interface UserRequest {
  name: string;
  email: string;
  password: string;
  phone: string;
  cpf?: string;
  role: UserRole;
  address?: AddressRequest;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  cpf?: string;
  role: UserRole;
  active: boolean;
  address?: AddressResponse;
  imageUrl?: string | null;
  createdAt?: string;
}

export interface UserPatchRequest {
  name?: string;
  email?: string;
  phone?: string;
  address?: AddressRequest;
}
