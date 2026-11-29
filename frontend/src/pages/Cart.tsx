'use client';

import { useState, useEffect, useRef } from 'react';
import PageWrapper from '@/components/layout/PageWrapper';
import Navbar from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { Home } from 'lucide-react';
import { useAuth } from '@/context/auth.context';
import { useNavigate } from 'react-router-dom';
import { deleteOrder, getOrderByUserId, updateOrder } from '@/services/order.service';
import { toast, Toaster } from 'sonner';
import type { Order, OrderItem } from '@/types/order.types';
import OrderSummary from '@/components/cart/OrderSummary';
import UserInfoCart from '@/components/cart/UserInfoCart';
import PaymentMethod from '@/components/cart/PaymentMethod';
import { deleteOrderItem, updateOrderItem } from '@/services/order-items.service';
import OrderStatusCard from '@/components/cart/OrderStatusCard';
import LoadingCards from '@/components/skeletons/LoadingCards';
import {
  cancelRestaurantOrder,
  checkoutOrder,
  confirmOrderReceived,
  deleteRestaurantOrder,
} from '@/services/restaurant-order.service';
import { useOrderEvents } from '@/hooks/useOrderEvents';
import { useCart } from '@/context/cart.context';
import {
  clearDemoCart,
  getDemoCart,
  updateDemoCartItemQuantity,
  type DemoCartItem,
} from '@/data/demo-restaurants';

export default function CartPage() {
  const [openSections, setOpenSections] = useState<string[]>(['order']);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [submitted, setSubmitted] = useState<Order[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const loadSequence = useRef(0);
  const [total, setTotal] = useState<number>(0);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [demoCart, setDemoCart] = useState<DemoCartItem[]>(getDemoCart);
  const isOpen = (section: string) => openSections.includes(section);
  const toggleSection = (section: string) => {
    setOpenSections(prev =>
      prev.includes(section) ? prev.filter(s => s !== section) : [...prev, section],
    );
  };
  const { refreshCount } = useCart();

  useEffect(() => {
    if (user?.id) {
      getTheOrderItem();
    } else {
      setLoadedUserId(null);
    }
    return () => {
      loadSequence.current++;
    };
  }, [user?.id]);

  const removeSubmitted = (orderId: string) =>
    setSubmitted(prev => prev.filter(o => o.id !== orderId));

  const handleCheckout = async () => {
    try {
      const order = orders[0];
      const placed = await checkoutOrder(order.id);
      setOrders([]);
      setTotal(0);
      setSubmitted(prev => [...prev, placed as unknown as Order]);
      refreshCount();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Unable to place the order');
    }
  };

  const handleCancelSubmitted = async (order: Order) => {
    try {
      await cancelRestaurantOrder(order.restaurantId!, order.id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Unable to cancel the order');
    }
  };

  const handleReceived = async (order: Order) => {
    try {
      await confirmOrderReceived(order.restaurantId!, order.id);
      removeSubmitted(order.id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Unable to confirm the order');
    }
  };

  const handleDismiss = async (order: Order) => {
    try {
      await deleteRestaurantOrder(order.restaurantId!, order.id);
      removeSubmitted(order.id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Unable to dismiss the order');
    }
  };

  // Real-time status updates for the buyer's submitted orders.
  useOrderEvents(!!user, event => {
    if (event.userId !== user?.id || !event.order) return;
    const updated = event.order as unknown as Order;
    if (event.type === 'order.deleted' || updated.status === 'done') {
      removeSubmitted(event.orderId);
      return;
    }
    setSubmitted(prev =>
      prev.some(o => o.id === updated.id)
        ? prev.map(o => (o.id === updated.id ? { ...o, ...updated } : o))
        : [...prev, updated],
    );
  }, () => {
    void getTheOrderItem();
  });

  const hasCartItems = orders.some(order => order.orderItems.length > 0);
  const loadingOrders = !!user?.id && loadedUserId !== user.id;
  const orderStatusCards = submitted.map(order => (
    <OrderStatusCard
      key={order.id}
      order={order}
      onCancel={handleCancelSubmitted}
      onReceived={handleReceived}
      onDismiss={handleDismiss}
    />
  ));

  const changeDemoQuantity = (itemId: string, quantity: number) => {
    setDemoCart(updateDemoCartItemQuantity(itemId, quantity));
  };

  const demoTotal = demoCart.reduce(
    (sum, cartItem) => sum + cartItem.item.price * cartItem.quantity,
    0,
  );

  // get the order item
  const getTheOrderItem = async () => {
    const userId = user?.id;
    if (!userId) return;
    const sequence = ++loadSequence.current;
    try {
      const res = await getOrderByUserId(userId);
      if (sequence === loadSequence.current && res) {
        const all = res.data as Order[];
        const orders = all.filter(order => !order.restaurantId);
        setSubmitted(all.filter(order => order.restaurantId && order.status !== 'done'));

        //setTotal
        let total = 0;
        orders.forEach(order => {
          total += order.total;
        });
        setTotal(total);

        // setOrders
        setOrders(orders);
      }
    } catch (error: any) {
      if (sequence === loadSequence.current) toast.error('unable to get order-items');
    } finally {
      if (sequence === loadSequence.current) setLoadedUserId(userId);
    }
  };

  // delete item
  const handleDeleteItem = async (order: Order, itemDelete: OrderItem) => {
    try {
      await deleteOrderItem(itemDelete.id);
      const itemPrice = itemDelete.price * itemDelete.quantity;
      const newTotal = total - itemPrice;

      // set Total order
      const newOrder = { total: newTotal };
      await updateOrder(order.id, newOrder);
      setTotal(newTotal);
      toast.success('Item removed from cart and updated the total');

      // update the item's number on the navbar
      refreshCount();
      // Optimistically update UI
      setOrders(prev =>
        prev.map(order =>
          order.id === order.id
            ? {
                ...order,
                orderItems: order.orderItems.filter(item => item.id !== itemDelete.id),
              }
            : order,
        ),
      );
    } catch (err) {
      toast.error('Failed to delete item or update item');
    }
  };

  // delete order
  const handleDeleteOrder = async () => {
    try {
      const orderId = orders[0].id; // hard code to delete the first order, currently has only 1 order, in future will research more
      await deleteOrder(orderId);
      setTotal(0);
      navigate('/landing');
      refreshCount();
    } catch (error: any) {
      toast.error('unable to delete the order by orderId');
    }
  };

  // update quantity
  const handleQuantityChange = async (
    orderChange: Order,
    orderItem: OrderItem,
    quantityChange: number,
  ) => {
    const orderChangeId = orderChange.id;
    const orderItemId = orderItem.id;
    try {
      const updateOrderItem1 = { quantity: quantityChange };
      const res = await updateOrderItem(orderItemId, updateOrderItem1);
      if (res) {
        setOrders(prev =>
          prev.map(order =>
            order.id === orderChangeId
              ? {
                  ...order,
                  orderItems: order.orderItems.map(item =>
                    item.id === orderItemId ? { ...item, quantity: Number(quantityChange) } : item,
                  ),
                }
              : order,
          ),
        );
        // update the total's ui
        const newTotal = total + orderItem.price * (quantityChange - orderItem.quantity);
        setTotal(newTotal);
        // update the item'quantity on Navbar
        refreshCount();
      }
    } catch (error: any) {
      toast.error('unable to update the item quantity');
    }
  };

  if (demoCart.length > 0) {
    return (
      <PageWrapper>
        <Navbar />
        <Toaster richColors position="top-center" />
        <main className="mx-auto max-w-3xl space-y-5 p-6">
          <Button variant="outline" onClick={() => navigate('/landing')}>
            <Home className="mr-2 h-4 w-4" />
            Continue browsing
          </Button>
          {loadingOrders ? <LoadingCards label="Loading your orders" /> : orderStatusCards}
          <section className="rounded-xl border bg-white p-5 shadow-sm">
            <h1 className="text-2xl font-semibold">Sample cart</h1>
            <p className="mt-1 text-sm text-gray-600">
              Sample cart items are saved in this browser and are not submitted as a real order.
              Menu prices and availability may be outdated.
            </p>
            <div className="mt-5 space-y-3">
              {demoCart.map(({ item, quantity, sourceLabel }) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 p-4"
                >
                  <div>
                    <h2 className="font-medium">{item.name}</h2>
                    {sourceLabel && <p className="text-sm text-gray-600">{sourceLabel}</p>}
                    <p className="text-sm text-gray-600">${item.price.toFixed(2)} each</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm" htmlFor={`demo-quantity-${item.id}`}>
                      Qty
                    </label>
                    <input
                      id={`demo-quantity-${item.id}`}
                      type="number"
                      min={0}
                      value={quantity}
                      onChange={event => changeDemoQuantity(item.id!, Number(event.target.value))}
                      className="w-20 rounded border px-2 py-1"
                    />
                    <span className="w-20 text-right font-medium">
                      ${(item.price * quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between border-t pt-4 text-lg font-semibold">
              <span>Sample total</span>
              <span>${demoTotal.toFixed(2)}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button onClick={() => toast.info('Sample checkout is for demonstration only.')}>
                checkout
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  clearDemoCart();
                  setDemoCart([]);
                }}
              >
                Clear sample cart
              </Button>
            </div>
          </section>
        </main>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <Navbar />
      <Toaster richColors position="top-center" />
      <div className="p-6 max-w-3xl mx-auto space-y-4">
        {/* Home Button */}
        <div className="mb-4">
          <Button
            variant="outline"
            onClick={() => {
              navigate('/landing');
            }}
          >
            <Home className="mr-2 w-4 h-4" />
            Home
          </Button>
        </div>

        {loadingOrders ? <LoadingCards label="Loading your cart and orders" /> : orderStatusCards}

        {!loadingOrders && hasCartItems && (
          <>
            {/* Order Summary */}
            <OrderSummary
              orders={orders}
              isEditing={isEditing}
              total={total}
              sectionNm="order"
              toggleSection={toggleSection}
              isOpen={isOpen('order')}
              setIsEditing={setIsEditing}
              handleQuantityChange={handleQuantityChange}
              handleDeleteItem={handleDeleteItem}
            />

            {/* User Info Section */}
            <UserInfoCart
              sectionNm="user"
              toggleSection={toggleSection}
              isOpen={isOpen('user')}
              user={user!}
            />

            {/* Payment Method Section */}
            <PaymentMethod
              sectionNm="payment"
              toggleSection={toggleSection}
              isOpen={isOpen('payment')}
            />

            {/* CTA Buttons */}
            <div className="flex flex-col col-end-1 gap-2 pt-6">
              {orders.some(order => order.orderItems.some(item => !item.menuItem)) && (
                <p role="status" className="text-sm text-red-600">
                  Remove unavailable items before proceeding to checkout.
                </p>
              )}
              <Button
                disabled={orders.some(order => order.orderItems.some(item => !item.menuItem))}
                onClick={handleCheckout}
              >
                Proceed to Checkout
              </Button>
              <Button
                variant={orders?.length === 0 ? 'outline' : 'destructive'}
                disabled={orders?.length === 0}
                onClick={() => {
                  handleDeleteOrder();
                }}
              >
                Cancel
              </Button>
            </div>
          </>
        )}
      </div>
    </PageWrapper>
  );
}
