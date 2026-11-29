import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { AuthProvider } from '@/context/auth.context';
import { CartProvider } from './context/cart.context.tsx';
import { OwnerOrdersProvider } from './context/owner-orders.context.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <CartProvider>
        <OwnerOrdersProvider>
          <App />
        </OwnerOrdersProvider>
      </CartProvider>
    </AuthProvider>
  </StrictMode>,
);
