import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Order } from '@/types/order.types';
import type { RestaurantOrderStatus } from '@/services/restaurant-order.service';
import { formatCurrency } from '@/utils/format';

const STEPS: RestaurantOrderStatus[] = ['pending', 'accepted', 'preparing', 'ready', 'done'];

const LABELS: Record<RestaurantOrderStatus, string> = {
  pending: 'Waiting for restaurant',
  accepted: 'Order accepted',
  preparing: 'Preparing your order',
  ready: 'Ready for pickup',
  done: 'Received',
  cancelled: 'Order cancelled',
  rejected: 'Order rejected by restaurant',
};

interface Props {
  order: Order;
  onCancel: (order: Order) => void;
  onReceived: (order: Order) => void;
  onDismiss: (order: Order) => void;
}

// Replaces the "Proceed to Checkout" button once the order is submitted.
export default function OrderStatusCard({ order, onCancel, onReceived, onDismiss }: Props) {
  const step = STEPS.indexOf(order.status);
  const failed = order.status === 'cancelled' || order.status === 'rejected';

  return (
    <Card className="shadow-md">
      <CardHeader>
        <CardTitle className="flex justify-between">
          <span>Order status</span>
          <span className={failed ? 'text-red-600' : 'text-green-700'}>{LABELS[order.status]}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!failed && (
          <ol className="flex gap-1">
            {STEPS.map((s, i) => (
              <li
                key={s}
                title={LABELS[s]}
                className={`h-2 flex-1 rounded ${i <= step ? 'bg-green-600' : 'bg-gray-200'}`}
              />
            ))}
          </ol>
        )}
        <ul className="text-sm text-gray-700">
          {order.orderItems.map(item => (
            <li key={item.id}>
              {item.quantity} × {item.itemName ?? item.menuItem?.name ?? 'Item'}
            </li>
          ))}
        </ul>
        <div className="flex justify-between font-semibold">
          <span>Total</span>
          <span>{formatCurrency(order.total)}</span>
        </div>
        <div className="flex gap-2">
          {(order.status === 'pending' || order.status === 'accepted') && (
            <Button variant="destructive" onClick={() => onCancel(order)}>
              Cancel order
            </Button>
          )}
          {order.status === 'ready' && (
            <Button onClick={() => onReceived(order)}>I received my order</Button>
          )}
          {failed && (
            <Button variant="outline" onClick={() => onDismiss(order)}>
              Dismiss
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
