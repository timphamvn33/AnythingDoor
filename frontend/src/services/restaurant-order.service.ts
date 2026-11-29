import api from '@/api/axios';

export type RestaurantOrderStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'done'
  | 'cancelled'
  | 'rejected';

export interface RestaurantOrder {
  id: string;
  userId: string;
  restaurantId: string;
  status: RestaurantOrderStatus;
  total: number;
  createdAt: string;
  user?: { id: string; name: string; phone: string | null };
  orderItems: { id: string; itemName: string | null; quantity: number; price: number }[];
}

export type OwnerOrderAction = 'accepted' | 'rejected' | 'preparing' | 'ready';

const base = (restaurantId: string) => `restaurant/${restaurantId}/orders`;

export const getRestaurantOrders = async (restaurantId: string) =>
  (await api.get<RestaurantOrder[]>(base(restaurantId))).data;

export const addRestaurantOrder = async (
  restaurantId: string,
  data: { items: { menuItemId: string; quantity: number }[]; addressId?: string },
) => (await api.post<RestaurantOrder>(base(restaurantId), data)).data;

export const editRestaurantOrder = async (
  restaurantId: string,
  orderId: string,
  data: { items?: { menuItemId: string; quantity: number }[]; addressId?: string },
) => (await api.patch<RestaurantOrder>(`${base(restaurantId)}/${orderId}`, data)).data;

export const deleteRestaurantOrder = async (restaurantId: string, orderId: string) =>
  api.delete(`${base(restaurantId)}/${orderId}`);

export const updateOwnerOrderStatus = async (
  restaurantId: string,
  orderId: string,
  action: OwnerOrderAction,
) => (await api.post<RestaurantOrder>(`${base(restaurantId)}/${orderId}/${action}`)).data;

export const checkoutOrder = async (orderId: string) =>
  (await api.post<RestaurantOrder>(`orders/${orderId}/checkout`)).data;

export const cancelRestaurantOrder = async (restaurantId: string, orderId: string) =>
  (await api.post<RestaurantOrder>(`${base(restaurantId)}/${orderId}/cancelled`)).data;

export const confirmOrderReceived = async (restaurantId: string, orderId: string) =>
  (await api.post<RestaurantOrder>(`${base(restaurantId)}/${orderId}/received`)).data;
