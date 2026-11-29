import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { MapPin, MessageCircle, ShoppingCart, Store } from 'lucide-react';
import { useAuth } from '@/context/auth.context';
import { cn } from '@/lib/utils';
import UserAvatar from '../shared/UserAvtDefault';
import { useCart } from '@/context/cart.context';
import { getDemoCart } from '@/data/demo-restaurants';
import { getCurrentLocation, LOCATION_UPDATED_EVENT } from '@/services/location.service';
import { useEffect, useState } from 'react';
import OrderBell, { GetOrdersButton } from './OrderBell';

export default function Navbar() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cartCount } = useCart();
  const [demoCartCount, setDemoCartCount] = useState(() =>
    getDemoCart().reduce((count, cartItem) => count + cartItem.quantity, 0),
  );
  const [currentLocation, setCurrentLocationState] = useState(() => getCurrentLocation());

  useEffect(() => {
    const updateDemoCartCount = () => {
      setDemoCartCount(getDemoCart().reduce((count, cartItem) => count + cartItem.quantity, 0));
    };
    window.addEventListener('demo-cart-updated', updateDemoCartCount);
    return () => window.removeEventListener('demo-cart-updated', updateDemoCartCount);
  }, []);

  useEffect(() => {
    const updateLocation = () => setCurrentLocationState(getCurrentLocation());
    window.addEventListener(LOCATION_UPDATED_EVENT, updateLocation);
    window.addEventListener('storage', updateLocation);
    return () => {
      window.removeEventListener(LOCATION_UPDATED_EVENT, updateLocation);
      window.removeEventListener('storage', updateLocation);
    };
  }, []);

  const locationBadge = currentLocation && (
    <div
      className="hidden sm:flex items-center gap-1 text-sm text-gray-900 max-w-[200px] cursor-pointer"
      title={currentLocation}
      onClick={() => navigate('/')}
    >
      <MapPin className="w-4 h-4 shrink-0" />
      <span className="truncate">{currentLocation}</span>
    </div>
  );

  return (
    <header className="sticky top-0 z-50 bg-gray-400/80 border-b shadow-sm">
      <div className="container mx-auto px-3 sm:px-4 py-2 sm:py-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-2 relative">
        {/* Responsive Logo Position */}
        <div
          className="text-xl sm:text-2xl lg:text-3xl font-semibold shrink-0 lg:absolute lg:left-1/2 lg:transform lg:-translate-x-1/2 cursor-pointer"
          onClick={() => navigate(user ? '/landing' : '/')}
        >
          AnythingDoor
        </div>

        {/* Right Side Buttons / Icons */}
        <div className="flex gap-2 sm:gap-4 items-center ml-auto">
          {!user ? (
            <>
              {locationBadge}
              <Button variant="outline" onClick={() => navigate('/chat?mode=buyer')}>
                <MessageCircle className="h-4 w-4 lg:mr-2" /> <span className="hidden lg:inline">Chat</span>
              </Button>
              <Button variant="outline" onClick={() => navigate('/sign-in')}>
                Sign In
              </Button>
              <Button onClick={() => navigate('/sign-up')}>Sign Up</Button>
              {demoCartCount > 0 && (
                <Button variant="outline" onClick={() => navigate('/landing/cart')}>
                  Cart ({demoCartCount})
                </Button>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-1 sm:gap-4">
                {user?.role.includes('restaurant_owner') && (
                  <>
                    <Button variant="outline" onClick={() => navigate('/landing/stores/owner')}>
                      <Store className="w-4 h-4 lg:mr-2" /> <span className="hidden lg:inline">My Restaurant</span>
                    </Button>
                    <GetOrdersButton onClick={() => navigate('/landing/orders')} />
                    <Button variant="outline" onClick={() => navigate('/chat?mode=owner')}>
                      <MessageCircle className="h-4 w-4 lg:mr-2" /> <span className="hidden lg:inline">Business AI</span>
                    </Button>
                  </>
                )}
                {!user?.role.includes('restaurant_owner') && (
                  <Button variant="outline" onClick={() => navigate('/chat?mode=buyer')}>
                    <MessageCircle className="h-4 w-4 lg:mr-2" /> <span className="hidden lg:inline">Chat</span>
                  </Button>
                )}

                {locationBadge}

                <OrderBell />

                <button
                  type="button"
                  aria-label="View cart and order status"
                  className="relative inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-10 w-10 p-2"
                  onClick={() => navigate('/landing/cart')}
                >
                  {/* Badge */}
                  {cartCount + demoCartCount > 0 && (
                    <span className="absolute -top-1 -left-1 z-10 inline-flex items-center justify-center rounded-full bg-destructive text-white text-xs font-semibold h-5 w-5">
                      {cartCount + demoCartCount}
                    </span>
                  )}
                  <ShoppingCart className="h-6 w-6 stroke-[2]" />
                </button>

                <div
                  onClick={() => navigate('/profile')}
                  className={cn(
                    'rounded-full cursor-pointer transition-colors',
                    'w-10 h-10 flex items-center justify-center',
                  )}
                >
                  <UserAvatar name={user?.name || ''} className="hover:bg-black hover:text-white" />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
