import { clsx } from 'clsx';
import { NavLink, Outlet } from 'react-router';

const tabs = [
  { path: '/cards', label: 'Cartes' },
  { path: '/modifiers', label: 'Modificateurs' },
];

export function Layout() {
  return (
    <main className="stack gap-4 p-6">
      <header className="row items-center gap-6">
        <h1 className="font-serif text-2xl">Epsilon · admin</h1>

        <nav className="row gap-1">
          {tabs.map((tab) => (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={({ isActive }) => clsx('rounded px-3 py-1 text-sm', isActive ? 'bg-accent text-paper' : 'text-muted')}
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <Outlet />
    </main>
  );
}
