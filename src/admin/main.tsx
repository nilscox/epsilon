import '@fontsource-variable/inter';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';

import { AdminPage } from './admin-page.tsx';

import './styles.css';

const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/cards" replace /> },
  { path: '/cards', element: <AdminPage tab="cards" /> },
  { path: '/modifiers', element: <AdminPage tab="modifiers" /> },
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
