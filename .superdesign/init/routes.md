# Routes

This app uses state-based routing through AppRoute and enderScreen() rather than React Router.

## Router Configuration

``tsx
import React from 'react';
import { HospitalityProvider, useHospitality } from './store/HospitalityStore';
import { AppShell } from './components/AppShell';
import { ToastContainer } from './components/ui';
import { PrintModal } from './components/PrintModal';
import { LoginScreen } from './screens/LoginScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { TableViewScreen } from './screens/TableViewScreen';
import { PosBillingScreen } from './screens/PosBillingScreen';
import { TenderDrawer } from './screens/TenderDrawer';
import { LiveOpsScreen } from './screens/LiveOpsScreen';
import { MenuManagementScreen } from './screens/MenuManagementScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { TapeChartScreen } from './screens/TapeChartScreen';
import { ReservationsScreen } from './screens/ReservationsScreen';
import { GuestsScreen } from './screens/GuestsScreen';
import { RoomsScreen } from './screens/RoomsScreen';
import { HousekeepingScreen } from './screens/HousekeepingScreen';
import { FoliosScreen } from './screens/FoliosScreen';
import { DesignShowcaseScreen, SettingsScreen } from './screens/SettingsScreen';

const MainApp: React.FC = () => {
  const { currentUser, route, toasts, dismissToast, storeStatus, storeFailed, saving, logout } = useHospitality();

  if (storeStatus) return (
    <main className="p-6 space-y-3" role="status">
      <p>{storeStatus}</p>
      {storeFailed && <div className="flex gap-4">
        <button onClick={() => location.reload()}>Reload Firestore data</button>
        <button onClick={logout}>Sign out</button>
      </div>}
    </main>
  );

  if (!currentUser) {
    return (
      <>
        <LoginScreen />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const renderScreen = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardScreen />;
      case 'pos-tables':
        return <TableViewScreen />;
      case 'pos-billing':
        return <PosBillingScreen />;
      case 'pos-live-ops':
        return <LiveOpsScreen />;
      case 'pos-menu':
        return <MenuManagementScreen />;
      case 'pos-reports':
        return <ReportsScreen />;
      case 'pms-tape-chart':
        return <TapeChartScreen />;
      case 'pms-reservations':
        return <ReservationsScreen />;
      case 'pms-guests':
        return <GuestsScreen />;
      case 'pms-rooms':
        return <RoomsScreen />;
      case 'pms-housekeeping':
        return <HousekeepingScreen />;
      case 'pms-folios':
        return <FoliosScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'design':
        return <DesignShowcaseScreen />;
      default:
        return <DashboardScreen />;
    }
  };

  return (
    <AppShell>
      {saving && <p role="status" className="text-xs">Saving to Firestore...</p>}
      {renderScreen()}
      <TenderDrawer />
      <PrintModal />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </AppShell>
  );
};

export default function App() {
  return (
    <HospitalityProvider>
      <MainApp />
    </HospitalityProvider>
  );
}


``

## Route Mapping

- pos-tables -> src/screens/TableViewScreen.tsx
- pos-billing -> src/screens/PosBillingScreen.tsx
- pos-live-ops -> src/screens/LiveOpsScreen.tsx
- pos-menu -> src/screens/MenuManagementScreen.tsx
- pos-reports -> src/screens/ReportsScreen.tsx
- settings -> src/screens/SettingsScreen.tsx
- design -> src/screens/SettingsScreen.tsx (DesignShowcaseScreen)
