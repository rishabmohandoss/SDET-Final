import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth';
import { Badge } from './ui';

const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/users', label: 'Users' },
  { to: '/trips', label: 'Trips' },
  { to: '/push', label: 'Push' },
  { to: '/apis', label: 'APIs' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/settings', label: 'Settings' },
];

export const Layout = () => {
  const { session, signOut } = useAuth();
  return (
    <div className="shell">
      <header className="bar">
        <div className="brand">TripSmart<span>Admin</span></div>
        <nav className="nav" aria-label="Admin sections">
          {NAV.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>{label}</NavLink>
          ))}
        </nav>
        <div className="who"><span>{session?.name}</span><Badge tone="ink">Admin</Badge><button className="linkbtn" onClick={() => void signOut()}>Sign out</button></div>
      </header>
      <main className="main"><Outlet /></main>
    </div>
  );
};
