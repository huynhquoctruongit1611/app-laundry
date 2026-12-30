import { apiClient, unwrap } from './client';
import type { LinkedShop, User } from '@/types/api';
import type { PosCredential } from '@/lib/posDevice';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  phone?: string;
}

export interface PosShop {
  shopId: string;
  shopName: string;
}

export interface PosDeviceInfo {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface LoginSession {
  id: string;
  userName: string;
  userEmail: string;
  role: 'ADMIN' | 'STAFF';
  method: 'PASSWORD' | 'POS' | 'SWITCH' | 'LEGACY';
  deviceName: string;
  appVersion: string | null;
  ip: string | null;
  createdAt: string;
  lastSeenAt: string;
  status: 'ACTIVE' | 'EXPIRED' | 'LOGGED_OUT' | 'REVOKED';
  isCurrent: boolean;
}

export const authApi = {
  sessions: () => unwrap<LoginSession[]>(apiClient.get('/auth/sessions')),
  revokeSession: (id: string) => apiClient.delete(`/auth/sessions/${id}`),
  logout: () => apiClient.post('/auth/logout', undefined, { timeout: 5000 }),
  pairPosDevice: (name: string) =>
    unwrap<PosCredential>(apiClient.post('/auth/pos-devices', { name })),
  posDevices: () => unwrap<PosDeviceInfo[]>(apiClient.get('/auth/pos-devices')),
  revokePosDevice: (id: string) => apiClient.delete(`/auth/pos-devices/${id}`),
  posShops: (cred: PosCredential) => unwrap<PosShop[]>(apiClient.post('/auth/pos/shops', cred)),
  posLogin: (cred: PosCredential, shopId: string) =>
    unwrap<LoginResponse>(apiClient.post('/auth/pos/login', { ...cred, shopId })),
  posUnpair: (cred: PosCredential) => apiClient.post('/auth/pos/unpair', cred),
  login: (payload: LoginPayload) =>
    unwrap<LoginResponse>(apiClient.post('/auth/login', payload)),
  me: () => unwrap<User>(apiClient.get('/auth/me')),
  register: (payload: RegisterPayload) =>
    unwrap<LoginResponse>(apiClient.post('/auth/register', payload)),
  linkedShops: () => unwrap<LinkedShop[]>(apiClient.get('/auth/linked-shops')),
  linkShop: (payload: LoginPayload) =>
    unwrap<LinkedShop[]>(apiClient.post('/auth/linked-shops', payload)),
  unlinkShop: (shopId: string) =>
    unwrap<LinkedShop[]>(apiClient.delete(`/auth/linked-shops/${shopId}`)),
  switchShop: (shopId: string) =>
    unwrap<LoginResponse>(apiClient.post('/auth/switch-shop', { shopId })),
  clearFcmToken: () => apiClient.delete('/auth/fcm-token', { timeout: 5000 }),
  updateFcmToken: (token: string) =>
    apiClient.patch('/auth/fcm-token', { token }),
};
