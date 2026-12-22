import '@fontsource-variable/inter';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';

import { CardsPage } from './cards-page.tsx';
import { Layout } from './layout.tsx';
import { ModifiersPage } from './modifiers-page.tsx';

import './styles.css';

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/cards" replace /> },
      { path: 'cards', element: <CardsPage /> },
      { path: 'modifiers', element: <ModifiersPage /> },
    ],
  },
]);

const root = document.getElementById('root');

if (!root) {
  throw new Error('Missing #root element');
}

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
