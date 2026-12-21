import '@fontsource-variable/inter';
import '@fontsource-variable/newsreader';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';

import { Layout } from './layout.tsx';
import { ModifiersPage } from './modifiers-page.tsx';
import { QuestionPage } from './question-page.tsx';
import { QuestionsPage } from './questions-page.tsx';
import { RulesPage } from './rules-page.tsx';

import './styles.css';

// The Vite base is the router prefix: deploy with `vite build --base=/public/path/`.
const router = createBrowserRouter(
  [
    {
      element: <Layout />,
      // Pathless route: an error is displayed inside the layout.
      children: [
        {
          errorElement: <p className="font-serif text-xl">Une erreur est survenue.</p>,
          children: [
            { index: true, element: <RulesPage /> },
            { path: 'questions', element: <QuestionsPage /> },
            { path: 'questions/:id', element: <QuestionPage /> },
            { path: 'modifiers', element: <ModifiersPage /> },
            { path: '*', element: <p className="font-serif text-xl">Cette page n’existe pas.</p> },
          ],
        },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);

const root = document.getElementById('root');

if (!root) {
  throw new Error('Missing #root element');
}

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
