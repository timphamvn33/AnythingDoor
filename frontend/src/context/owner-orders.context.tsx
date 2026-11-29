import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/context/auth.context';
import { getStores } from '@/services/store.service';
import {
  getRestaurantOrders,
  updateOwnerOrderStatus,
  type OwnerOrderAction,
  type RestaurantOrder,
  type RestaurantOrderStatus,
} from '@/services/restaurant-order.service';
import { useOrderEvents, type OrderEvent } from '@/hooks/useOrderEvents';

const STATUS_MESSAGE: Partial<Record<RestaurantOrderStatus, string>> = {
  accepted: 'Your order was accepted',
  preparing: 'Your order is being prepared',
  ready: 'Your order is ready for pickup',
  rejected: 'Your order was rejected',
  cancelled: 'Your order was cancelled',
};

const isOpen = (o: RestaurantOrder) =>
  ['pending', 'accepted', 'preparing', 'ready'].includes(o.status);

interface OwnerOrdersContextProps {
  isOwner: boolean;
  orders: RestaurantOrder[];
  loading: boolean;
  loadError: string;
  pendingCount: number;
  advance: (order: RestaurantOrder, action: OwnerOrderAction) => Promise<void>;
}

const OwnerOrdersContext = createContext<OwnerOrdersContextProps>({
  isOwner: false,
  orders: [],
  loading: false,
  loadError: '',
  pendingCount: 0,
  advance: async () => {},
});

export const useOwnerOrders = () => useContext(OwnerOrdersContext);

// Single live source of truth for the owner's open orders (bell, button and orders page).
export const OwnerOrdersProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const isOwner = !!user?.role?.includes('restaurant_owner');
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');
  const ownedStores = useRef<Set<string>>(new Set());
  const loadSequence = useRef(0);

  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    if (!user || !isOwner) {
      setOrders([]);
      setLoadedUserId(null);
      setLoadError('');
      ownedStores.current = new Set();
      return;
    }
    try {
      const res = await getStores(user.id);
      const stores: { id: string }[] = res?.data ?? [];
      if (sequence !== loadSequence.current) return;
      ownedStores.current = new Set(stores.map(s => s.id));
      const lists = await Promise.all(stores.map(s => getRestaurantOrders(s.id)));
      if (sequence !== loadSequence.current) return;
      setOrders(lists.flat());
      setLoadError('');
    } catch (error) {
      if (sequence !== loadSequence.current) return;
      setLoadError('Unable to load orders. Please try again later.');
      console.error('Unable to load owner orders', error);
      toast.error('Unable to load owner orders.');
    } finally {
      if (sequence === loadSequence.current) setLoadedUserId(user.id);
    }
  }, [user, isOwner]);

  useEffect(() => {
    void load();
  }, [load]);

  useOrderEvents(!!user, (event: OrderEvent) => {
    const { order } = event;
    if (ownedStores.current.has(event.restaurantId) && order) {
      setOrders(prev => {
        const rest = prev.filter(o => o.id !== event.orderId);
        // Received/cancelled/deleted orders drop off the owner's list.
        return event.type === 'order.deleted' || !isOpen(order) ? rest : [...rest, order];
      });
      if (event.type === 'order.created') {
        toast.info(`New order from ${order.user?.name ?? 'a customer'}`);
      }
    }
    if (
      event.userId === user?.id &&
      event.type === 'order.status_changed' &&
      event.actorId !== user.id
    ) {
      const message = event.status && STATUS_MESSAGE[event.status];
      if (message) toast.info(message);
    }
  }, () => {
    void load();
  });

  const advance = async (order: RestaurantOrder, action: OwnerOrderAction) => {
    try {
      await updateOwnerOrderStatus(order.restaurantId, order.id, action);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Unable to update the order');
    }
  };

  return (
    <OwnerOrdersContext.Provider
      value={{
        isOwner,
        orders,
        loading: isOwner && loadedUserId !== user?.id,
        loadError,
        pendingCount: orders.filter(o => o.status === 'pending').length,
        advance,
      }}
    >
      {children}
    </OwnerOrdersContext.Provider>
  );
};
