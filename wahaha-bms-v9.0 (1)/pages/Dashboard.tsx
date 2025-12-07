
import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../App';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { AlertCircle, Truck, CheckCircle, FileText } from 'lucide-react';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const context = useContext(AppContext);
  if (!context) return null;
  const { waybills, dispatches, invoices } = context;

  const pendingDispatch = waybills.filter(w => !w.dispatchId).length;
  const totalWeight = waybills.reduce((sum, w) => sum + w.weight, 0);
  const abnormalDispatches = dispatches.filter(d => d.cargoStatus !== '正常送达').length;
  const matchedInvoices = invoices.filter(i => i.status === 'MATCHED').length;

  const chartData = [
    { name: '待调度', value: pendingDispatch, color: '#f59e0b' },
    { name: '运输中', value: dispatches.length, color: '#3b82f6' },
    { name: '异常', value: abnormalDispatches, color: '#ef4444' },
    { name: '已结算', value: matchedInvoices, color: '#10b981' },
  ];

  const StatCard = ({ title, value, subtext, icon: Icon, color }: any) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-start space-x-4">
      <div className={`p-3 rounded-lg ${color} bg-opacity-10 text-${color.split('-')[1]}-600`}>
        <Icon size={24} className={color.replace('bg-', 'text-')} />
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="待调度运单" 
          value={pendingDispatch} 
          subtext="需尽快安排车辆"
          icon={AlertCircle}
          color="bg-orange-500"
        />
        <StatCard 
          title="本月总吨位" 
          value={`${totalWeight.toFixed(1)} 吨`} 
          subtext="累计发货重量"
          icon={Truck}
          color="bg-blue-500"
        />
        <StatCard 
          title="发票匹配率" 
          value={`${((matchedInvoices / invoices.length || 0) * 100).toFixed(0)}%`} 
          subtext={`${invoices.length} 张发票已导入`}
          icon={FileText}
          color="bg-indigo-500"
        />
        <StatCard 
          title="安全交付率" 
          value={`${((1 - abnormalDispatches / (dispatches.length || 1)) * 100).toFixed(1)}%`} 
          subtext={`${abnormalDispatches} 单异常记录`}
          icon={CheckCircle}
          color="bg-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6">业务状态概览</h3>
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

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-4">快捷入口</h3>
          <div className="space-y-3">
             <button 
               onClick={() => navigate('/import')}
               className="w-full text-left px-4 py-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-700 font-medium transition-colors"
             >
               + 导入新运单
             </button>
             <button 
               onClick={() => navigate('/dispatch')}
               className="w-full text-left px-4 py-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-700 font-medium transition-colors"
             >
               + 新增车辆调度
             </button>
             <button 
               onClick={() => navigate('/finance')}
               className="w-full text-left px-4 py-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-700 font-medium transition-colors"
             >
               $ 发起运费支付
             </button>
          </div>
          
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-100">
            <h4 className="text-sm font-bold text-blue-800 mb-2">系统通知</h4>
            <p className="text-xs text-blue-600">
              V9.0 更新：新增回单“有争议”状态，并在破损扣款时强制要求输入金额。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
