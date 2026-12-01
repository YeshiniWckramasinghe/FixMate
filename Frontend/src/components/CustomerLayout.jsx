import AppShell from './AppShell';

const NAV = [
  { to: '/services', label: 'Browse services', icon: 'search' },
  { to: '/my-bookings', label: 'My bookings', icon: 'calendar' },
];

// Customer side: Figma sidebar + top bar around the page.
export default function CustomerLayout({ children }) {
  return (
    <AppShell workspace="Customer" roleLabel="Customer" nav={NAV} logoTo="/services" headerSearch>
      {children}
    </AppShell>
  );
}