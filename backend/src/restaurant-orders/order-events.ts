import { OrderStatus } from '@db/generated/prisma/client';

export type OrderEventType =
  | 'order.created'
  | 'order.updated'
  | 'order.status_changed'
  | 'order.deleted';

export interface OrderEvent {
  type: OrderEventType;
  orderId: string;
  restaurantId: string;
  userId: string;
  status?: OrderStatus;
  actorId?: string;
  order?: unknown;
  at: string;
}

export const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: [OrderStatus.accepted, OrderStatus.rejected, OrderStatus.cancelled],
  accepted: [OrderStatus.preparing, OrderStatus.cancelled],
  preparing: [OrderStatus.ready],
  ready: [OrderStatus.done],
  done: [],
  cancelled: [],
  rejected: [],
};

export const ACTIVE_STATUSES: OrderStatus[] = [
  OrderStatus.pending,
  OrderStatus.accepted,
  OrderStatus.preparing,
  OrderStatus.ready,
];

export const DELETABLE_STATUSES: OrderStatus[] = [
  OrderStatus.pending,
  OrderStatus.cancelled,
  OrderStatus.rejected,
  OrderStatus.done,
];

export const canTransition = (from: OrderStatus, to: OrderStatus): boolean =>
  STATUS_TRANSITIONS[from].includes(to);

export const restaurantRoom = (restaurantId: string) => `restaurant:${restaurantId}`;
export const userRoom = (userId: string) => `user:${userId}`;
