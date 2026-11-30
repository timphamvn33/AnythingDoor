import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { MapPin, Menu, MessageCircle, ShoppingCart, Store, User, Users, Briefcase, Shield } from 'lucide-react';
import { getMyWork } from '@/services/employee.service';
import { useAuth } from '@/context/auth.context';
import { cn } from '@/lib/utils';
import UserAvatar from '../shared/UserAvtDefault';
import { useCart } from '@/context/cart.context';
import { getDemoCart } from '@/data/demo-restaurants';
import { getCurrentLocation, LOCATION_UPDATED_EVENT } from '@/services/location.service';
import { useEffect, useState } from 'react';
import OrderBell, { GetOrdersButton } from './OrderBell';
import { useOwnerOrders } from '@/context/owner-orders.context';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export default function Navbar() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cartCount } = useCart();
  const { pendingCount } = useOwnerOrders();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoCartCount, setDemoCartCount] = useState(() =>
    getDemoCart().reduce((count, cartItem) => count + cartItem.quantity, 0),
  );
  const [currentLocation, setCurrentLocationState] = useState(() => getCurrentLocation());
  const [isEmployee, setIsEmployee] = useState(false);
  const [accountsDialogOpen, setAccountsDialogOpen] = useState(false);
  const [accountCount, setAccountCount] = useState('1');
  const isAdmin = user?.role.includes('admin') ?? false;
  const canManageStores = isAdmin || (user?.role.includes('restaurant_owner') ?? false);
  const validAccountCount = Number.isInteger(Number(accountCount)) && Number(accountCount) >= 1 && Number(accountCount) <= 50;

  const openAccountsPage = () => {
    const count = Number(accountCount);
    if (!Number.isInteger(count) || count < 1 || count > 50) return;
    setAccountsDialogOpen(false);
    navigate(`/landing/admin/accounts?count=${count}`);
  };
  const showAccountsDialog = () => {
    setMobileMenuOpen(false);
    setAccountsDialogOpen(true);
  };

  useEffect(() => {
    let active = true;
    setIsEmployee(false);
    if (user?.id) {
      getMyWork()
        .then(list => active && setIsEmployee(list.length > 0))
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    const updateDemoCartCount = () => {
      setDemoCartCount(getDemoCart().reduce((count, cartItem) => count + cartItem.quantity, 0));
    };
    window.addEventListener('demo-cart-updated', updateDemoCartCount);
    return () => window.removeEventListener('demo-cart-updated', updateDemoCartCount);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 640px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileMenuOpen(false);
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  const navigateFromMobile = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };
  const totalCartCount = cartCount + demoCartCount;
  const menuLabel = [
    'Open navigation menu',
    pendingCount > 0 ? `${pendingCount} pending ${pendingCount === 1 ? 'order' : 'orders'}` : '',
    totalCartCount > 0 ? `${totalCartCount} cart ${totalCartCount === 1 ? 'item' : 'items'}` : '',
  ].filter(Boolean).join(', ');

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
        <div
          className="text-xl sm:text-2xl lg:text-3xl font-semibold shrink-0 cursor-pointer"
          onClick={() => navigate(user ? '/landing' : '/')}
        >
          AnythingDoor
        </div>

        {/* Right Side Buttons / Icons */}
        <div className="hidden sm:flex gap-2 sm:gap-4 items-center ml-auto">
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
              <Dialog open={accountsDialogOpen} onOpenChange={setAccountsDialogOpen}>
                <DialogContent>
                  <DialogHeader><DialogTitle>Create accounts</DialogTitle></DialogHeader>
                  <label className="block text-sm">
                    Number of accounts (1–50)
                    <Input
                      aria-label="Number of accounts"
                      type="number"
                      min="1"
                      max="50"
                      value={accountCount}
                      onChange={event => setAccountCount(event.target.value)}
                    />
                  </label>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setAccountsDialogOpen(false)}>Cancel</Button>
                    <Button disabled={!validAccountCount} onClick={openAccountsPage}>Create</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <div className="flex items-center gap-1 sm:gap-4">
                {canManageStores && (
                  <>
                    <Button variant="outline" onClick={() => navigate('/landing/stores/owner')}>
                      <Store className="w-4 h-4 lg:mr-2" />
                      <span className="hidden lg:inline">
                        {isAdmin ? 'Manage restaurants' : 'My Restaurant'}
                      </span>
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        navigate(
                          isAdmin
                            ? '/landing/admin/employees'
                            : `/landing/store/employees/${user?.id ?? ''}`,
                        )
                      }
                    >
                      <Users className="w-4 h-4 lg:mr-2" />
                      <span className="hidden lg:inline">Employees</span>
                    </Button>
                    {!isAdmin && (
                      <>
                        <GetOrdersButton onClick={() => navigate('/landing/orders')} />
                        <Button variant="outline" onClick={() => navigate('/chat?mode=owner')}>
                          <MessageCircle className="h-4 w-4 lg:mr-2" />
                          <span className="hidden lg:inline">Business AI</span>
                        </Button>
                      </>
                    )}
                  </>
                )}
                {(!user?.role.includes('restaurant_owner') || isAdmin) && (
                  <Button variant="outline" onClick={() => navigate('/chat?mode=buyer')}>
                    <MessageCircle className="h-4 w-4 lg:mr-2" />
                    <span className="hidden lg:inline">Chat</span>
                  </Button>
                )}
                {isAdmin && (
                  <Button
                    aria-label="Create accounts"
                    variant="outline"
                    onClick={showAccountsDialog}
                  >
                    <Shield className="h-4 w-4 lg:mr-2" />
                    <span className="hidden lg:inline">Create accounts</span>
                  </Button>
                )}
                {isEmployee && (
                  <Button variant="outline" onClick={() => navigate('/landing/my-work')}>
                    <Briefcase className="h-4 w-4 lg:mr-2" /> <span className="hidden lg:inline">My Work</span>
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
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="relative ml-auto sm:hidden"
              aria-label={menuLabel}
            >
              <Menu />
              {(pendingCount > 0 || totalCartCount > 0) && (
                <span aria-hidden="true" className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-destructive" />
              )}
            </Button>
          </SheetTrigger>
          <SheetContent className="w-80 max-w-[90vw] overflow-y-auto" aria-describedby={undefined}>
            <SheetHeader>
              <SheetTitle>Navigation</SheetTitle>
            </SheetHeader>
            <nav aria-label="Mobile navigation" className="flex flex-col gap-3 px-4 pb-4">
              {canManageStores ? (
                <>
                  <Button variant="outline" className="justify-start" onClick={() => navigateFromMobile('/landing/stores/owner')}>
                    <Store /> {isAdmin ? 'Manage restaurants' : 'My Restaurant'}
                  </Button>
                  <Button variant="outline" className="justify-start" onClick={() => navigateFromMobile(isAdmin ? '/landing/admin/employees' : `/landing/store/employees/${user?.id ?? ''}`)}>
                    <Users /> Employees
                  </Button>
                  {!isAdmin && (
                    <>
                      <GetOrdersButton mobile onClick={() => navigateFromMobile('/landing/orders')} />
                      <OrderBell mobile />
                      <Button variant="outline" className="justify-start" onClick={() => navigateFromMobile('/chat?mode=owner')}>
                        <MessageCircle /> Business AI
                      </Button>
                    </>
                  )}
                </>
              ) : null}
              {(!user?.role.includes('restaurant_owner') || isAdmin) && (
                <Button variant="outline" className="justify-start" onClick={() => navigateFromMobile('/chat?mode=buyer')}>
                  <MessageCircle /> Chat
                </Button>
              )}
              {isAdmin && (
                <Button variant="outline" className="justify-start" onClick={showAccountsDialog}>
                  <Shield /> Create accounts
                </Button>
              )}
              {isEmployee && (
                <Button variant="outline" className="justify-start" onClick={() => navigateFromMobile('/landing/my-work')}>
                  <Briefcase /> My Work
                </Button>
              )}
              {currentLocation && (
                <Button variant="outline" className="justify-start" onClick={() => navigateFromMobile('/')}>
                  <MapPin /> <span className="truncate">{currentLocation}</span>
                </Button>
              )}
              {!user ? (
                <>
                  <Button variant="outline" className="justify-start" onClick={() => navigateFromMobile('/sign-in')}>Sign In</Button>
                  <Button className="justify-start" onClick={() => navigateFromMobile('/sign-up')}>Sign Up</Button>
                  {demoCartCount > 0 && (
                    <Button variant="outline" className="justify-start" onClick={() => navigateFromMobile('/landing/cart')}>
                      <ShoppingCart /> Cart ({demoCartCount})
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <Button variant="outline" className="justify-start" onClick={() => navigateFromMobile('/landing/cart')}>
                    <ShoppingCart /> Cart{totalCartCount > 0 && ` (${totalCartCount})`}
                  </Button>
                  <Button variant="outline" className="justify-start" onClick={() => navigateFromMobile('/profile')}>
                    <User /> Profile
                  </Button>
                </>
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
