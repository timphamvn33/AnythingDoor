import type { RestaurantOrderStatus } from '@/services/restaurant-order.service';
import type { ItemProps } from './item.types';

export interface OrderItem {
  id: string;
  menuItemId: string | null;
  itemName: string | null;
  orderId: string;
  price: number;
  quantity: number;
  menuItem: ItemProps | null;
}

export interface Order {
  id: string;
  userId: string;
  addressId: string | null;
  paymentId: string | null;
  status: RestaurantOrderStatus;
  total: number;
  restaurantId: string | null;
  submittedAt: string | null;
  orderItems: OrderItem[];
  createdAt: string;
  updatedAt: string;
}
