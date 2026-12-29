import type { ComponentType } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import AppShell from '../components/AppShell';
import PageLoading from '../components/PageLoading';
import HomePage from '../pages/HomePage';
import NotFoundPage from '../pages/NotFoundPage';
import { GuestOnly, RequireAuth } from './guards';

/** Charge une page à la demande : le bundle initial reste léger. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
});

export const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  {
    // Pages ouvertes depuis un e-mail : accessibles connecté ou non (on peut cliquer un lien depuis un autre navigateur).
    HydrateFallback: PageLoading,
    children: [
      { path: '/forgot-password', lazy: page(() => import('../pages/ForgotPasswordPage')) },
      { path: '/reset-password', lazy: page(() => import('../pages/ResetPasswordPage')) },
      { path: '/verify-email', lazy: page(() => import('../pages/VerifyEmailPage')) },
    ],
  },
  {
    element: <GuestOnly />,
    HydrateFallback: PageLoading,
    children: [
      { path: '/login', lazy: page(() => import('../pages/LoginPage')) },
      { path: '/register', lazy: page(() => import('../pages/RegisterPage')) },
    ],
  },
  {
    element: <RequireAuth />,
    HydrateFallback: PageLoading,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/app', lazy: page(() => import('../pages/DashboardPage')) },
          { path: '/app/chat', lazy: page(() => import('../pages/ChatPage')) },
          { path: '/app/chat/:conversationId', lazy: page(() => import('../pages/ChatPage')) },
          { path: '/app/wallet', lazy: page(() => import('../pages/WalletPage')) },
          {
            // Console d'administration : la porte (administrateur + double authentification) enveloppe toutes les pages.
            path: '/admin',
            lazy: page(() => import('../components/admin/AdminGate')),
            children: [
              { index: true, lazy: page(() => import('../pages/admin/AdminOverviewPage')) },
              { path: 'exchange-rate', lazy: page(() => import('../pages/admin/AdminExchangeRatePage')) },
              { path: 'models', lazy: page(() => import('../pages/admin/AdminModelsPage')) },
              { path: 'payment-methods', lazy: page(() => import('../pages/admin/AdminPaymentMethodsPage')) },
              { path: 'audit', lazy: page(() => import('../pages/admin/AdminAuditPage')) },
            ],
          },
          { path: '/app/wallet/recharge', lazy: page(() => import('../pages/RechargePage')) },
          { path: '/app/wallet/recharge/result', lazy: page(() => import('../pages/RechargeResultPage')) },
          { path: '/app/wallet/recharge/simulator', lazy: page(() => import('../pages/RechargeSimulatorPage')) },
          { path: '/app/models', lazy: page(() => import('../pages/ModelsPage')) },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export const createAppRouter = () => createBrowserRouter(routes);
