import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Truck, Upload, Calculator, Receipt, ListChecks } from 'lucide-react';

const Sidebar: React.FC = () => {
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors duration-200 ${
      isActive ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <div className="w-64 bg-slate-900 h-screen flex flex-col flex-shrink-0 text-white">
      <div className="p-6 border-b border-slate-700">
        <h1 className="text-2xl font-bold tracking-tight text-blue-400">Wahaha BMS</h1>
        <p className="text-xs text-slate-500 mt-1">Version 9.0 (Web)</p>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        <NavLink to="/" className={navClass}>
          <LayoutDashboard size={20} />
          <span>概览仪表盘</span>
        </NavLink>
        
        <div className="pt-4 pb-2 px-4 text-xs font-semibold text-slate-500 uppercase">业务流程</div>
        
        <NavLink to="/import" className={navClass}>
          <Upload size={20} />
          <span>数据导入</span>
        </NavLink>
        <NavLink to="/waybills" className={navClass}>
          <ListChecks size={20} />
          <span>运单管理</span>
        </NavLink>
        <NavLink to="/dispatch" className={navClass}>
          <Truck size={20} />
          <span>车辆调度</span>
        </NavLink>
        <NavLink to="/calculation" className={navClass}>
          <Calculator size={20} />
          <span>产值核算</span>
        </NavLink>
        <NavLink to="/finance" className={navClass}>
          <Receipt size={20} />
          <span>发票与支付</span>
        </NavLink>
      </nav>

      <div className="p-4 border-t border-slate-700">
        <div className="flex items-center space-x-3 text-slate-400 text-sm">
          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
            A
          </div>
          <div>
            <p className="text-white">Admin User</p>
            <p className="text-xs">Logistics Dept</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;