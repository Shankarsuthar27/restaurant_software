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
import { DesignShowcaseScreen, SettingsScreen } from './screens/SettingsScreen';
import { SystemCatalogScreen } from './screens/SystemCatalogScreen';
import { TablesSetupScreen } from './screens/TablesSetupScreen';
import { SuperAdminDashboard } from './screens/SuperAdminDashboard';
import { PublicQRMenu } from './screens/PublicQRMenu';
import { QRPendingOrdersPanel } from './components/QRPendingOrdersPanel';

function parsePublicQrRoute(pathname: string): { restaurantId: string; tableNumber: string } | null {
  const match = pathname.match(/^\/order\/([^/]+)\/([^/]+)\/?$/);
  if (!match) return null;
  return {
    restaurantId: decodeURIComponent(match[1]),
    tableNumber: decodeURIComponent(match[2]),
  };
}

const MainApp: React.FC = () => {
  const { currentUser, superAdminMode, route, toasts, dismissToast, storeStatus, storeFailed, saving, logout } = useHospitality();

  const publicQrParams = parsePublicQrRoute(window.location.pathname);
  if (publicQrParams) {
    return <PublicQRMenu restaurantId={publicQrParams.restaurantId} tableNumber={publicQrParams.tableNumber} />;
  }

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
    const isAdminLoginPath = window.location.pathname.replace(/\/+$/, '') === '/admin';
    return (
      <>
        <LoginScreen adminOnly={isAdminLoginPath} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (currentUser.role === 'super_admin' && superAdminMode) {
    return (
      <>
        <SuperAdminDashboard />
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
      case 'pos-tables-setup':
        return <TablesSetupScreen />;
      case 'system-catalog':
        return <SystemCatalogScreen />;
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
      <div key={route} className="page-enter">
        {renderScreen()}
      </div>
      <TenderDrawer />
      <QRPendingOrdersPanel />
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

