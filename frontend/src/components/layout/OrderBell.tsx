import { useState } from 'react';
import { Bell, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useOwnerOrders } from '@/context/owner-orders.context';
import OrderActions from '@/components/shared/OrderActions';

// Bell with live order notifications for owners.
export default function OrderBell() {
  const { isOwner, orders, pendingCount, advance } = useOwnerOrders();
  const [open, setOpen] = useState(false);

  if (!isOwner) return null;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Orders"
        onClick={() => setOpen(o => !o)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-accent"
      >
        {pendingCount > 0 && (
          <span className="absolute -top-1 -right-1 z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-semibold text-white">
            {pendingCount}
          </span>
        )}
        <Bell className="h-6 w-6" />
      </button>
      {open && (
        <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 mt-2 sm:w-96 max-h-[70vh] overflow-y-auto rounded-md border bg-white p-3 shadow-lg">
          <h3 className="mb-2 font-semibold">Orders to take care of</h3>
          {orders.length === 0 && <p className="text-sm text-gray-500">No open orders.</p>}
          {orders.map(order => (
            <OrderActions key={order.id} order={order} advance={advance} />
          ))}
        </div>
      )}
    </div>
  );
}

// Greyed out with no open orders; blinks red when the owner has orders to handle.
export function GetOrdersButton({ onClick }: { onClick: () => void }) {
  const { orders } = useOwnerOrders();
  const hasOrders = orders.length > 0;
  return (
    <Button
      disabled={!hasOrders}
      onClick={onClick}
      className={
        hasOrders
          ? 'animate-pulse bg-red-600 text-white hover:bg-red-700'
          : 'bg-gray-300 text-gray-500'
      }
    >
      <ClipboardList className="h-4 w-4 lg:mr-2" />
      <span className="hidden lg:inline">Get Orders</span>
      {hasOrders && <span className="lg:ml-1">({orders.length})</span>}
    </Button>
  );
}
