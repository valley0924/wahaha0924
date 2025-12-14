import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import ImportData from './pages/ImportData';
import ContractUpload from './pages/ContractUpload';
import DispatchManagement from './pages/DispatchManagement';
import WaybillManagement from './pages/WaybillManagement';
import PaymentSettlement from './pages/PaymentSettlement';
import ValueCalculation from './pages/ValueCalculation';
import ERPData from './pages/ERPData';
import BasePriceManagement from './pages/BasePriceManagement';

import Finance from './pages/Finance';
import Statistics from './pages/Statistics';
import { Waybill, DispatchRecord, Invoice, Contract } from './types';
import { waybillApi, healthApi } from './services/apiService';

// Global Context Definition
interface AppContextType {
  waybills: Waybill[];
  setWaybills: React.Dispatch<React.SetStateAction<Waybill[]>>;
  dispatches: DispatchRecord[];
  setDispatches: React.Dispatch<React.SetStateAction<DispatchRecord[]>>;
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  contracts: Contract[];
  setContracts: React.Dispatch<React.SetStateAction<Contract[]>>;
}

export const AppContext = React.createContext<AppContextType | null>(null);

const App: React.FC = () => {
  // Centralized State
  const [waybills, setWaybills] = useState<Waybill[]>([]);
  const [dispatches, setDispatches] = useState<DispatchRecord[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [isLoading, setIsLoading] = useState(true); // 添加全局加载状态

  // Init Data - 从API获取真实数据
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      
      try {
        // 直接从API获取运单数据
        console.log('🔄 开始调用运单API...');
        
        // 确保API调用成功
        const waybillsResponse = await waybillApi.getWaybills({ limit: 1000 });
        console.log('📦 运单API响应:', waybillsResponse);
        
        if (waybillsResponse.success && waybillsResponse.data && Array.isArray(waybillsResponse.data)) {
          console.log('📋 运单数据:', waybillsResponse.data);
          console.log('📊 运单数量:', waybillsResponse.data.length);
          setWaybills(waybillsResponse.data);
          console.log(`✅ 成功加载 ${waybillsResponse.data.length} 条运单数据`);
        } else {
          console.error('❌ API返回失败或数据为空:', waybillsResponse.message || '数据为空');
          
          // 即使API返回失败，也不要使用模拟数据，使用空数组
          setWaybills([]);
        }
      } catch (error) {
        console.error('❌ API调用失败:', error);
        
        // 即使API调用失败，也不要使用模拟数据，使用空数组
        setWaybills([]);
      } finally {
        // 其他模块使用空数据
        setDispatches([]);
        setInvoices([]);
        setContracts([]);
        
        console.log('🔧 App状态初始化完成:', {
          waybills: waybills.length,
          dispatches: 0,
          invoices: 0,
          contracts: 0
        });
        
        setIsLoading(false);
      }
    };
    
    loadData();
  }, []);

  // 全局加载状态
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent mx-auto"></div>
          <h2 className="mt-4 text-xl font-semibold text-slate-800">娃哈哈业务管理系统</h2>
          <p className="mt-2 text-slate-500">正在初始化数据...</p>
        </div>
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ waybills, setWaybills, dispatches, setDispatches, invoices, setInvoices, contracts, setContracts }}>
      <HashRouter>
        <div className="flex h-screen bg-slate-50">
          <Sidebar />
          <main className="flex-1 overflow-x-hidden overflow-y-auto relative">
            <header className="bg-white shadow-sm sticky top-0 z-10 px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-semibold text-slate-800">娃哈哈业务管理系统</h2>
              <div className="text-sm text-slate-500">
                当前环境: React Web / Local Mode
              </div>
            </header>
            <div className="p-6 max-w-7xl mx-auto pb-20">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                {/* 菜单顺序：数据导入 → 合同管理 → 运单管理 → 车辆调度 → 产值计算 → 支付结算 → ERP 数据 → 迅尔发票 → 统计分析 */}
                <Route path="/import" element={<ImportData />} />
                <Route path="/contract" element={<ContractUpload />} />
                <Route path="/waybills" element={<WaybillManagement />} />
                <Route path="/dispatch" element={<DispatchManagement />} />

                <Route path="/calculation" element={<ValueCalculation />} />
                <Route path="/payment" element={<PaymentSettlement />} />
                <Route path="/erp" element={<ERPData />} />
                <Route path="/finance" element={<Finance />} />
                <Route path="/statistics" element={<Statistics />} />

                {/* 基价管理等其他功能 */}
                <Route path="/baseprice" element={<BasePriceManagement />} />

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