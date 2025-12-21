import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Upload, FileText, ListChecks, Truck, DollarSign, Database, Receipt, BarChart3, Calculator, Settings } from 'lucide-react';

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

        {/* 无分组菜单列表 - 按业务流程顺序 */}
        <NavLink to="/import" className={navClass} data-order={1}>
          <Upload size={20} />
          <span>数据导入</span>
        </NavLink>
        <NavLink to="/contract" className={navClass} data-order={2}>
          <FileText size={20} />
          <span>合同管理</span>
        </NavLink>

        <NavLink to="/waybills" className={navClass} data-order={3}>
          <ListChecks size={20} />
          <span>运单管理</span>
        </NavLink>
        <NavLink to="/dispatch" className={navClass} data-order={4}>
          <Truck size={20} />
          <span>车辆调度</span>
        </NavLink>
        <NavLink to="/calculation" className={navClass} data-order={5.5}>
          <Calculator size={20} />
          <span>产值计算</span>
        </NavLink>
        <NavLink to="/payment" className={navClass} data-order={6}>
          <DollarSign size={20} />
          <span>支付结算</span>
        </NavLink>
        <NavLink to="/erp" className={navClass} data-order={7}>
          <Database size={20} />
          <span>ERP 数据</span>
        </NavLink>
        <NavLink to="/finance" className={navClass} data-order={8}>
          <Receipt size={20} />
          <span>迅尔发票</span>
        </NavLink>
        <NavLink to="/statistics" className={navClass} data-order={9}>
          <BarChart3 size={20} />
          <span>统计分析</span>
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
