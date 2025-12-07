import React, { useContext } from 'react';
import { AppContext } from '../App';
import { Receipt, Check, AlertCircle, Link } from 'lucide-react';

const Finance: React.FC = () => {
  const context = useContext(AppContext);
  if (!context) return null;
  const { invoices, waybills, setInvoices } = context;

  // Auto match logic simulation
  const handleAutoMatch = () => {
    const updatedInvoices = invoices.map(inv => {
      if (inv.status === 'MATCHED') return inv;
      // Try match by deliveryOrderNo
      const match = waybills.find(w => w.deliveryOrderNo === inv.deliveryOrderNo);
      if (match) {
        return { ...inv, status: 'MATCHED' as const, linkedWaybillId: match.id };
      }
      return inv;
    });
    setInvoices(updatedInvoices);
  };

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">发票与支付管理</h2>
        <button 
          onClick={handleAutoMatch}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center shadow-sm"
        >
          <Link size={18} className="mr-2" /> 自动关联发票
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Unmatched Invoices */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center space-x-2 mb-4 text-orange-600">
            <AlertCircle size={20} />
            <h3 className="font-bold">待关联发票 ({invoices.filter(i => i.status === 'PENDING').length})</h3>
          </div>
          <div className="space-y-3">
             {invoices.filter(i => i.status === 'PENDING').length === 0 ? (
               <p className="text-slate-400 text-sm">所有发票已关联完毕。</p>
             ) : (
               invoices.filter(i => i.status === 'PENDING').map(inv => (
                 <div key={inv.id} className="p-3 border rounded-lg bg-orange-50 border-orange-100 flex justify-between items-center">
                   <div>
                     <p className="text-sm font-bold text-slate-700">{inv.invoiceNo}</p>
                     <p className="text-xs text-slate-500">交货单: {inv.deliveryOrderNo}</p>
                   </div>
                   <div className="text-right">
                     <p className="font-mono text-slate-700">¥{inv.amount}</p>
                     <button className="text-xs text-blue-600 hover:underline mt-1">手动关联</button>
                   </div>
                 </div>
               ))
             )}
          </div>
        </div>

        {/* Payment Requests */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center space-x-2 mb-4 text-green-600">
            <Receipt size={20} />
            <h3 className="font-bold">已生成支付申请</h3>
          </div>
          <div className="space-y-3">
             <div className="p-4 border rounded-lg bg-slate-50">
               <div className="flex justify-between mb-2">
                 <span className="text-sm font-bold">PAY-2023-10-001</span>
                 <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">已审批</span>
               </div>
               <p className="text-xs text-slate-500 mb-2">关联调度: DP001 (云A-88888)</p>
               <div className="flex justify-between items-end border-t pt-2">
                 <span className="text-xs text-slate-500">申请日期: 2023-10-28</span>
                 <span className="font-bold text-slate-800">¥2,450.00</span>
               </div>
             </div>
          </div>
        </div>
      </div>
      
      {/* Full Invoice List */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b bg-slate-50 font-medium text-slate-700">发票明细全表</div>
        <table className="w-full text-sm text-left">
          <thead className="bg-white text-slate-500 border-b">
            <tr>
              <th className="p-4">发票号</th>
              <th className="p-4">交货单号</th>
              <th className="p-4 text-right">金额</th>
              <th className="p-4 text-center">状态</th>
              <th className="p-4">关联运单ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.map(inv => (
              <tr key={inv.id} className="hover:bg-slate-50">
                <td className="p-4 font-medium">{inv.invoiceNo}</td>
                <td className="p-4 text-slate-600">{inv.deliveryOrderNo}</td>
                <td className="p-4 text-right font-mono">¥{inv.amount.toFixed(2)}</td>
                <td className="p-4 text-center">
                  {inv.status === 'MATCHED' ? (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      <Check size={12} className="mr-1" /> 已关联
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                      待关联
                    </span>
                  )}
                </td>
                <td className="p-4 text-xs text-slate-400">
                  {inv.linkedWaybillId || '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Finance;