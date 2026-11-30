import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Home from './pages/Home';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import LandingPage from './pages/Landing';
import StorePage from './pages/Store';
import Profile from './pages/Profile';
import Stores from './pages/Stores';
import EmployeesPage from './pages/Employees';
import MyWorkPage from './pages/MyWork';
import { Toaster } from 'sonner';
import CartPage from './pages/Cart';
import Chatbot from './pages/Chatbot';
import SousLabRestaurantPage from './pages/SousLabRestaurant';
import OwnerOrdersPage from './pages/OwnerOrders';
import AdminAccounts from './pages/AdminAccounts';
import AdminEmployees from './pages/AdminEmployees';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Home />} />
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/sign-up" element={<SignUp />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/landing/my-work" element={<MyWorkPage />} />
        <Route path="/landing/store/employees/:id" element={<EmployeesPage />} />
        <Route path="/landing/store/:storeId" element={<StorePage />} />
        <Route path="/landing/souslab/:restaurantId" element={<SousLabRestaurantPage />} />
        <Route path="/landing/stores/owner" element={<Stores />} />
        <Route path="/landing/orders" element={<OwnerOrdersPage />} />
        <Route path="/landing/admin/accounts" element={<AdminAccounts />} />
        <Route path="/landing/admin/employees" element={<AdminEmployees />} />
        <Route path="/landing/cart" element={<CartPage />} />
        <Route path="/chat" element={<Chatbot />} />
      </Routes>
      <Toaster richColors position="top-center" />
    </AnimatePresence>
  );
}

function App() {
  return (
    <Router>
      <AnimatedRoutes />
    </Router>
  );
}

export default App;
