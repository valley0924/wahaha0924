import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import ImportData from './pages/ImportData';
import DispatchManagement from './pages/DispatchManagement';
import WaybillManagement from './pages/WaybillManagement';
import ValueCalculation from './pages/ValueCalculation';
import Finance from './pages/Finance';
import { Waybill, DispatchRecord, Invoice } from './types';
import { generateMockWaybills, generateMockDispatches, generateMockInvoices } from './services/mockData';

// Global Context Definition
interface AppContextType {
  waybills: Waybill[];
  setWaybills: React.Dispatch<React.SetStateAction<Waybill[]>>;
  dispatches: DispatchRecord[];
  setDispatches: React.Dispatch<React.SetStateAction<DispatchRecord[]>>;
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
}

export const AppContext = React.createContext<AppContextType | null>(null);

const App: React.FC = () => {
  // Centralized State
  const [waybills, setWaybills] = useState<Waybill[]>([]);
  const [dispatches, setDispatches] = useState<DispatchRecord[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  // Init Data
  useEffect(() => {
    // In a real app, this would check localStorage or API
    setWaybills(generateMockWaybills());
    setDispatches(generateMockDispatches());
    setInvoices(generateMockInvoices());
  }, []);

  return (
    <AppContext.Provider value={{ waybills, setWaybills, dispatches, setDispatches, invoices, setInvoices }}>
      <HashRouter>
        <div className="flex h-screen bg-slate-50">
          <Sidebar />
          <main className="flex-1 overflow-x-hidden overflow-y-auto relative">
            <header className="bg-white shadow-sm sticky top-0 z-10 px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-semibold text-slate-800">云南管理系统业务全流程</h2>
              <div className="text-sm text-slate-500">
                当前环境: React Web / Local Mode
              </div>
            </header>
            <div className="p-6 max-w-7xl mx-auto pb-20">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/import" element={<ImportData />} />
                <Route path="/waybills" element={<WaybillManagement />} />
                <Route path="/dispatch" element={<DispatchManagement />} />
                <Route path="/calculation" element={<ValueCalculation />} />
                <Route path="/finance" element={<Finance />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </main>
        </div>
      </HashRouter>
    </AppContext.Provider>
  );
};

export default App;