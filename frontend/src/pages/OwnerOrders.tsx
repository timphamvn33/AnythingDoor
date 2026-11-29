import PageWrapper from '@/components/layout/PageWrapper';
import Navbar from '@/components/layout/Navbar';
import OrderActions from '@/components/shared/OrderActions';
import LoadingCards from '@/components/skeletons/LoadingCards';
import { useOwnerOrders } from '@/context/owner-orders.context';

export default function OwnerOrdersPage() {
  const { orders, advance, loading, loadError } = useOwnerOrders();

  return (
    <PageWrapper>
      <Navbar />
      <main className="mx-auto max-w-3xl space-y-4 p-6">
        <h1 className="text-2xl font-semibold">Orders</h1>
        {loading && <LoadingCards label="Loading orders" />}
        {!loading && loadError && <p role="alert" className="text-red-700">{loadError}</p>}
        {!loading && !loadError && orders.length === 0 && (
          <p className="text-gray-600">No open orders right now.</p>
        )}
        {!loading && orders.map(order => (
          <OrderActions key={order.id} order={order} advance={advance} />
        ))}
      </main>
    </PageWrapper>
  );
}
