import { Button } from '@/components/ui/button';
import type {
  OwnerOrderAction,
  RestaurantOrder,
  RestaurantOrderStatus,
} from '@/services/restaurant-order.service';

const NEXT_ACTION: Partial<
  Record<RestaurantOrderStatus, { action: OwnerOrderAction; label: string }>
> = {
  pending: { action: 'accepted', label: 'Accept' },
  accepted: { action: 'preparing', label: 'Start preparing' },
  preparing: { action: 'ready', label: 'Mark ready' },
};

interface Props {
  order: RestaurantOrder;
  advance: (order: RestaurantOrder, action: OwnerOrderAction) => void;
}

export default function OrderActions({ order, advance }: Props) {
  const next = NEXT_ACTION[order.status];
  return (
    <div className="mb-2 rounded border p-2 text-sm">
      <div className="flex justify-between">
        <span className="font-medium">{order.user?.name ?? 'Customer'}</span>
        <span className="capitalize">{order.status}</span>
      </div>
      <ul className="my-1 text-gray-600">
        {order.orderItems.map(i => (
          <li key={i.id}>
            {i.quantity} × {i.itemName ?? 'Item'}
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between">
        <span>${Number(order.total).toFixed(2)}</span>
        <div className="flex gap-2">
          {order.status === 'pending' && (
            <Button size="sm" variant="outline" onClick={() => advance(order, 'rejected')}>
              Reject
            </Button>
          )}
          {next && (
            <Button size="sm" onClick={() => advance(order, next.action)}>
              {next.label}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
