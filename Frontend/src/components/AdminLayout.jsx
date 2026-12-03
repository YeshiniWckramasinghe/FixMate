import AppShell from './AppShell';

const NAV = [
  { to: '/admin/dashboard', label: 'Overview', icon: 'grid' },
  { to: '/admin/users', label: 'Users & providers', icon: 'users' },
  { to: '/admin/bookings', label: 'Bookings', icon: 'calendar' },
];

// Admin side: Figma sidebar + top bar around the page.
export default function AdminLayout({ children }) {
  return (
    <AppShell workspace="Admin" roleLabel="Administrator" nav={NAV} logoTo="/admin/dashboard">
      {children}
    </AppShell>
  );
}