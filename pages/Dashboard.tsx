import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../App';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { AlertCircle, Truck, CheckCircle, FileText, DollarSign, Package, TrendingUp } from 'lucide-react';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const context = useContext(AppContext);
  const [timePeriod, setTimePeriod] = useState<'day' | 'week' | 'month' | 'year'>('month');

  if (!context) return null;
  const { waybills, dispatches, invoices } = context;

  // 核心数据计算
  const pendingDispatch = waybills.filter(w => !w.dispatchId).length;
  const totalWeight = waybills.reduce((sum, w) => {
    // 确保weight是数字类型，避免类型错误
    const weight = parseFloat(w.weight);
    return sum + (isNaN(weight) ? 0 : weight);
  }, 0);
  const abnormalDispatches = dispatches.filter(d => d.cargoStatus !== '正常送达').length;
  const matchedInvoices = invoices.filter(i => i.status === 'MATCHED').length;

  // 新增指标：月度销售额（基于运单数量与重量估算）
  const monthlySalesAmount = (waybills.length * 150).toFixed(0);

  // 新增指标：回单状态
  const receivedReceipts = waybills.filter(w => w.receiptStatus === '已获取').length;
  const unreceiviedReceipts = waybills.filter(w => w.receiptStatus === '未获取').length;

  // 新增指标：结算状态
  const settledOrders = dispatches.filter(d => d.receiptStatus === '已寄回' || d.receiptStatus === '已获取').length;
  const unsettledOrders = dispatches.length - settledOrders;

  // 业务状态概览数据
  const chartData = [
    { name: '待调度', value: pendingDispatch, color: '#f59e0b' },
    { name: '运输中', value: dispatches.filter(d => d.cargoStatus === '正常送达').length, color: '#3b82f6' },
    { name: '异常', value: abnormalDispatches, color: '#ef4444' },
    { name: '已结算', value: matchedInvoices, color: '#10b981' },
    { name: '已收回', value: receivedReceipts, color: '#8b5cf6' },
    { name: '未收回', value: unreceiviedReceipts, color: '#64748b' },
  ];

  // 月度趋势数据（示例）
  const trendData = [
    { month: '9月', sales: 15000 },
    { month: '10月', sales: 18000 },
    { month: '11月', sales: 21500 },
    { month: '12月', sales: parseInt(monthlySalesAmount) },
  ];

  // 回单状态占比数据
  const receiptStatusData = [
    { name: '已收回', value: receivedReceipts, color: '#10b981' },
    { name: '未收回', value: unreceiviedReceipts, color: '#ef4444' },
  ];

  // 结算状态占比数据
  const settlementStatusData = [
    { name: '已结算', value: settledOrders, color: '#10b981' },
    { name: '未结算', value: unsettledOrders, color: '#eab308' },
  ];

  const StatCard = ({ title, value, subtext, icon: Icon, color, bgColor, onClick }: any) => (
    <div 
      onClick={onClick}
      className={`${bgColor} p-6 rounded-xl shadow-sm border border-slate-100 flex items-start space-x-4 cursor-pointer hover:shadow-md transition-shadow`}
    >
      <div className={`p-3 rounded-lg bg-opacity-10`}>
        <Icon size={24} className={color} />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <h3 className="text-2xl font-bold text-slate-800 mt-1">{value}</h3>
        <p className="text-xs text-slate-400 mt-1">{subtext}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* 核心指标卡片第一行 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="待调度运单" 
          value={pendingDispatch} 
          subtext="需尽快安排车辆"
          icon={AlertCircle}
          color="text-orange-600"
          bgColor="bg-white"
          onClick={() => navigate('/import')}
        />
        <StatCard 
          title="本月总吨位" 
          value={`${totalWeight.toFixed(1)} 吨`} 
          subtext="累计发货重量"
          icon={Truck}
          color="text-blue-600"
          bgColor="bg-white"
        />
        <StatCard 
          title="月度销售额" 
          value={`¥${monthlySalesAmount}`} 
          subtext={`${waybills.length} 单订单`}
          icon={DollarSign}
          color="text-green-600"
          bgColor="bg-white"
        />
        <StatCard 
          title="发票匹配率" 
          value={`${((matchedInvoices / invoices.length || 0) * 100).toFixed(0)}%`} 
          subtext={`${invoices.length} 张发票已导入`}
          icon={FileText}
          color="text-indigo-600"
          bgColor="bg-white"
        />
      </div>

      {/* 回单状态和结算状态指标卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="已收回回单" 
          value={receivedReceipts} 
          subtext="已获取并上传"
          icon={CheckCircle}
          color="text-green-600"
          bgColor="bg-white"
          onClick={() => navigate('/statistics')}
        />
        <StatCard 
          title="未收回回单" 
          value={unreceiviedReceipts} 
          subtext="待提交和上传"
          icon={AlertCircle}
          color="text-red-600"
          bgColor="bg-red-50"
          onClick={() => navigate('/waybills')}
        />
        <StatCard 
          title="已结算订单" 
          value={settledOrders} 
          subtext="已完成结算流程"
          icon={CheckCircle}
          color="text-green-600"
          bgColor="bg-white"
        />
        <StatCard 
          title="未结算订单" 
          value={unsettledOrders} 
          subtext="待结算处理"
          icon={AlertCircle}
          color="text-yellow-600"
          bgColor="bg-yellow-50"
          onClick={() => navigate('/payment')}
        />
      </div>

      {/* 可视化图表区 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 业务状态概览 */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
            <Package size={20} className="mr-2 text-blue-600" />
            业务状态概览
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={80} />
                <Tooltip />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 月度销售额趋势 */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
            <TrendingUp size={20} className="mr-2 text-green-600" />
            月度销售额趋势
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => `¥${value}`} />
                <Legend />
                <Line type="monotone" dataKey="sales" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 4 }} name="销售额" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 双饼图展示 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 回单状态占比 */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6">回单状态占比</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={receiptStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value, percent }) => `${name} ${value} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {receiptStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 结算状态占比 */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6">结算状态占比</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={settlementStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value, percent }) => `${name} ${value} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {settlementStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 快捷入口和系统通知 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-4">快捷入口</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <button 
               onClick={() => navigate('/import')}
               className="px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 text-blue-700 font-medium transition-colors"
             >
               + 导入新运单
             </button>
             <button 
               onClick={() => navigate('/dispatch')}
               className="px-4 py-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-700 font-medium transition-colors"
             >
               + 新增车辆调度
             </button>
             <button 
               onClick={() => navigate('/finance')}
               className="px-4 py-3 bg-green-50 hover:bg-green-100 rounded-lg border border-green-200 text-green-700 font-medium transition-colors"
             >
               $ 发起运费支付
             </button>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
            <h4 className="text-sm font-bold text-blue-800 mb-2">系统通知</h4>
            <p className="text-xs text-blue-600">
              V10.0 更新：新增ERP数据模块、统计分析、产值计算等功能，支持回单与结算状态实时监控。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;