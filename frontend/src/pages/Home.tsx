'use client';

import Footer from '@/components/layout/Footer';
import Navbar from '@/components/layout/Navbar';
import PageWrapper from '@/components/layout/PageWrapper';
import Logo from '@/components/shared/Logo';
import LocationAutocomplete from '@/components/shared/LocationAutocomplete';
import { Button } from '@/components/ui/button';
import { ClipboardList, MapPin, Search, ShoppingBag, Store, Truck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast, Toaster } from 'sonner';
import { getCurrentLocation, setCurrentLocation } from '@/services/location.service';
import type { LocationSuggestion } from '@/services/discovery.service';

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentLocationInput, setCurrentLocationInput] = useState(() => getCurrentLocation());
  const [locationError, setLocationError] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LocationSuggestion | null>(null);

  useEffect(() => {
    const toastMsg = location.state?.toastMessage;
    if (toastMsg) {
      toast.success(toastMsg);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state]);

  const handleSaveLocation = () => {
    const trimmed = currentLocationInput.trim();
    if (trimmed.length < 3 || trimmed.length > 200) {
      setLocationError('Enter a US address, city and state, or ZIP code.');
      return;
    }
    setCurrentLocation(trimmed);
    navigate('/landing', {
      state: {
        discoveryLocation: trimmed,
        discoverySuggestionToken:
          selectedLocation?.label === trimmed ? selectedLocation.token : undefined,
      },
    });
  };
  return (
    <>
      <PageWrapper>
        <Navbar />
        <Toaster position="top-center" richColors />
        <main>
          <section id="get-started" className="min-h-screen flex items-center justify-center px-4">
            <div className="text-center max-w-xl mx-auto">
              <div className="mb-4">
                <Logo />
              </div>
              <p className="text-lg text-gray-600 mb-6">
                Get your favorite food delivered fast to your doorstep. Simple, convenient, and
                always delicious.
              </p>

              <form
                onSubmit={event => {
                  event.preventDefault();
                  handleSaveLocation();
                }}
              >
                <div className="mb-4 relative">
                  <LocationAutocomplete
                    id="home-location"
                    placeholder="Enter your location"
                    value={currentLocationInput}
                    onChange={value => {
                      setCurrentLocationInput(value);
                      setSelectedLocation(null);
                      setLocationError('');
                    }}
                    onSelect={setSelectedLocation}
                    inputClassName="bg-white border border-gray-300 focus:border-black focus:ring-0 rounded-xl px-4 py-2 text-base pl-10"
                  />
                  <MapPin className="pointer-events-none absolute left-3 top-2 text-gray-400 w-5 h-5" />
                </div>
                {locationError && (
                  <p role="alert" className="mb-4 text-sm text-red-700">
                    {locationError}
                  </p>
                )}
                <p className="mb-4 text-sm text-gray-600">
                  Typing sends your input to Geoapify for US address suggestions. Get Started
                  searches for restaurants near your location.
                </p>
                <Button type="submit" className="text-base px-6 py-3 rounded-xl w-full sm:w-auto">
                  Get Started
                </Button>
              </form>
            </div>
          </section>

          <section aria-labelledby="home-customers" className="bg-orange-50 px-4 py-20 sm:py-28">
            <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2 md:gap-16">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-orange-700">
                  For food lovers
                </p>
                <h2
                  id="home-customers"
                  className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl"
                >
                  Find your next favorite meal
                </h2>
                <p className="mt-5 text-lg leading-relaxed text-gray-600">
                  Browse and search restaurants and menu items, all in one place.
                </p>
                <a
                  href="#get-started"
                  className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-gray-900 px-5 py-3 font-medium text-white hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
                >
                  Find restaurants
                </a>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-white p-6 shadow-sm">
                  <Search aria-hidden="true" className="h-8 w-8 text-orange-700" />
                  <h3 className="mt-4 text-lg font-semibold">Discover food</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">
                    Search restaurants and menus to find what you are craving.
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-6 shadow-sm">
                  <ShoppingBag aria-hidden="true" className="h-8 w-8 text-orange-700" />
                  <h3 className="mt-4 text-lg font-semibold">Stay in the loop</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">
                    Place and manage orders with live order events.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section aria-labelledby="home-owners" className="px-4 py-20 sm:py-28">
            <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2 md:gap-16">
              <div className="flex items-center justify-center rounded-3xl bg-amber-100 p-12 text-amber-800 md:order-2">
                <Store aria-hidden="true" className="h-24 w-24" strokeWidth={1.25} />
              </div>
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-orange-700">
                  For restaurant owners
                </p>
                <h2 id="home-owners" className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
                  Ready to build your dream store?
                </h2>
                <p className="mt-5 text-lg leading-relaxed text-gray-600">
                  Keep your restaurant and team organized in one place.
                </p>
                <ul className="mt-6 space-y-4 text-gray-700">
                  <li className="flex gap-3">
                    <ClipboardList
                      aria-hidden="true"
                      className="h-6 w-6 shrink-0 text-orange-700"
                    />
                    <span>Create and manage restaurants and menus.</span>
                  </li>
                  <li className="flex gap-3">
                    <Users aria-hidden="true" className="h-6 w-6 shrink-0 text-orange-700" />
                    <span>Manage employee records, schedules, shifts, and leave requests.</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="home-drivers"
            className="bg-gray-900 px-4 py-20 text-white sm:py-28"
          >
            <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 sm:flex-row sm:items-center sm:gap-12">
              <div className="rounded-3xl bg-white/10 p-8 text-orange-200">
                <Truck aria-hidden="true" className="h-16 w-16" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-orange-200">
                  For drivers
                </p>
                <h2 id="home-drivers" className="mt-3 text-3xl font-bold sm:text-4xl">
                  Ready to deliver with us?
                </h2>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-gray-300">
                  Interested in delivering food? Contact the admin to get an invitation to become a
                  driver.
                </p>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </PageWrapper>
    </>
  );
}
