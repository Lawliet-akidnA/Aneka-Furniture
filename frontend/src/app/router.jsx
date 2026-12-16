import { createBrowserRouter } from 'react-router';
import { PublicLayout } from '@/layouts/public-layout.jsx';
import { AdminLayout } from '@/layouts/admin-layout.jsx';
import HomePage from '@/features/public/home-page.jsx';
import ProgressPage from '@/features/public/progress-page.jsx';
import LoginPage from '@/features/auth/login-page.jsx';
import DashboardPage from '@/features/dashboard/dashboard-page.jsx';
import CustomersPage from '@/features/customers/customers-page.jsx';
import CustomerDetailPage from '@/features/customers/customer-detail-page.jsx';
import OrdersPage from '@/features/orders/orders-page.jsx';
import OrderNewPage from '@/features/orders/order-new-page.jsx';
import OrderDetailPage from '@/features/orders/order-detail-page.jsx';
import ProductionPage from '@/features/production/production-page.jsx';
import DeliveriesPage from '@/features/deliveries/deliveries-page.jsx';
import NotFoundPage from '@/pages/not-found-page.jsx';
import { ADMIN_LOGIN_PATH } from '@/config/routes.js';

export const router = createBrowserRouter([
  {
    // Halaman publik untuk pelanggan: tanpa login, hanya baca.
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/progres', element: <ProgressPage /> },
    ],
  },
  { path: ADMIN_LOGIN_PATH, element: <LoginPage /> },
  {
    // AdminLayout sekaligus menjadi penjaga rute (wajib login).
    path: '/admin',
    element: <AdminLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'customers', element: <CustomersPage /> },
      { path: 'customers/:id', element: <CustomerDetailPage /> },
      { path: 'orders', element: <OrdersPage /> },
      { path: 'orders/new', element: <OrderNewPage /> },
      { path: 'orders/:id', element: <OrderDetailPage /> },
      { path: 'production', element: <ProductionPage /> },
      { path: 'deliveries', element: <DeliveriesPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
