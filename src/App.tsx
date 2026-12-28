import React, { useState } from 'react';
import { CustomersView } from './components/CustomersView';
import { DashboardView } from './components/DashboardView';
import { ExpensesView } from './components/ExpensesView';
import { Layout } from './components/Layout';
import { LockScreen } from './components/LockScreen';
import { PaymentsView } from './components/PaymentsView';
import { ProductsView } from './components/ProductsView';
import { ProfitLossView } from './components/ProfitLossView';
import { PurchasesView } from './components/PurchasesView';
import { ReportsView } from './components/ReportsView';
import { SalesView } from './components/SalesView';
import { SecurityBackupView } from './components/SecurityBackupView';
import { StockView } from './components/StockView';
import { StoreProvider, useStore } from './store/useStore';
import { TabRoute } from './types';

const AppShell: React.FC = () => {
  const { isLocked } = useStore();
  const [activeTab, setActiveTab] = useState<TabRoute>('dashboard');

  if (isLocked) {
    return <LockScreen />;
  }

  return (
    <Layout activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
      {activeTab === 'sales' && <SalesView />}
      {activeTab === 'stock' && <StockView />}
      {activeTab === 'products' && <ProductsView />}
      {activeTab === 'purchases' && <PurchasesView />}
      {activeTab === 'customers' && <CustomersView />}
      {activeTab === 'payments' && <PaymentsView />}
      {activeTab === 'expenses' && <ExpensesView />}
      {activeTab === 'pnl' && <ProfitLossView />}
      {activeTab === 'reports' && <ReportsView />}
      {activeTab === 'settings' && <SecurityBackupView />}
    </Layout>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
