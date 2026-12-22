import { clsx } from 'clsx';
import { useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';

import { toggleModifier, useActiveModifiers } from './modifier-store.ts';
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
  const active = useActiveModifiers();
  const [expanded, setExpanded] = useState(false);

  if (active.length === 0) {
    return null;
  }

  return (
    <footer className="sticky bottom-0 z-10 border-t bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto stack w-full max-w-xl gap-2 px-5 py-3">
        <span className="text-xs font-semibold tracking-widest text-muted uppercase">
          {active.length > 1 ? 'Modificateurs' : 'Modificateur'}
        </span>
        {active.map((modifier) => (
          <div key={modifier.id} className="row items-center gap-3">
            <button type="button" onClick={() => setExpanded(!expanded)} className="stack flex-1 gap-0.5 text-start">
              <span className="font-serif text-lg leading-tight">{modifier.name}</span>
              <span
                className={clsx(
                  'text-xs leading-snug text-muted',
                  !expanded && (active.length > 1 ? 'line-clamp-1' : 'line-clamp-2'),
                )}
              >
                {modifier.description}
              </span>
              <MinPlayers minPlayers={modifier.minPlayers} />
            </button>
            <button
              type="button"
              onClick={() => toggleModifier(modifier.id)}
              aria-label={`Retirer ${modifier.name}`}
              className="p-1 text-muted"
            >
              <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </footer>
  );
}
