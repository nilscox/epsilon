import { clsx } from 'clsx';
import { useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';

import { useActiveModifier } from './modifier-store.ts';
import { MinPlayers } from './modifiers-page.tsx';

const tabs = [
  { to: '/questions', label: 'Questions' },
  { to: '/modifiers', label: 'Modificateurs' },
];

export function Layout() {
  return (
    <div className="stack min-h-dvh">
      <header className="sticky top-0 z-10 border-b bg-paper/90 backdrop-blur">
        <nav className="mx-auto row max-w-xl items-center justify-between px-5 py-4">
          <Link to="/" className="row items-center gap-2.5 font-serif text-2xl font-medium tracking-tight">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-7" />
            <span className="text-trim">Epsilon</span>
          </Link>

          <div className="row gap-5 text-sm">
            {tabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={({ isActive }) => (isActive ? 'font-semibold text-accent' : 'text-muted')}
              >
                {tab.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-5 py-8">
        <Outlet />
      </main>

      <Footer />
      <ScrollRestoration />
    </div>
  );
}

function Footer() {
  const modifier = useActiveModifier();
  const [expanded, setExpanded] = useState(false);

  if (!modifier) {
    return null;
  }

  return (
    <footer className="sticky bottom-0 z-10 border-t bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="mx-auto stack w-full max-w-xl gap-0.5 px-5 py-3 text-start"
      >
        <span className="text-xs font-semibold tracking-widest text-muted uppercase">Modificateur</span>
        <span className="font-serif text-lg leading-tight">{modifier.name}</span>
        <span className={clsx('text-xs leading-snug text-muted', !expanded && 'line-clamp-2')}>{modifier.description}</span>
        <MinPlayers minPlayers={modifier.minPlayers} />
      </button>
    </footer>
  );
}
