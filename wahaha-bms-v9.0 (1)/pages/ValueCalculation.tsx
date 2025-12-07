import React, { useState, useContext } from 'react';
import { AppContext } from '../App';
import { MOCK_CONTRACT_PRICES } from '../constants';
import { Calculator, Calendar } from 'lucide-react';

const ValueCalculation: React.FC = () => {
  const context = useContext(AppContext);
  const [startDate, setStartDate] = useState('2023-10-01');
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [calculated, setCalculated] = useState(false);

  if (!context) return null;
  const { waybills, setWaybills, dispatches } = context;

  const handleCalculate = () => {
    // Logic:
    // 1. Filter Dispatches by Date Range
    // 2. Find associated Waybills
    // 3. Match Price by Route Code
    // 4. Update Waybills with UnitPrice and TotalValue

    const targetDispatches = dispatches.filter(d => 
      d.dispatchDate >= startDate && d.dispatchDate <= endDate
    );
    const targetDispatchIds = targetDispatches.map(d => d.id);

    const updatedWaybills = waybills.map(w => {
      if (w.dispatchId && targetDispatchIds.includes(w.dispatchId)) {
        const priceObj = MOCK_CONTRACT_PRICES.find(p => p.routeCode === w.routeCode);
        const price = priceObj ? priceObj.pricePerTon : 0;
        return {
          ...w,
          unitPrice: price,
          calculatedValue: price * w.weight
        };
      }
      return w;
    });

    setWaybills(updatedWaybills);
    setCalculated(true);
  };

  // Grouped Result for "Average Price per Truck"
  const getTruckGroups = () => {
    if (!calculated) return [];
    
    // Group waybills by Dispatch ID
    return dispatches.filter(d => d.dispatchDate >= startDate && d.dispatchDate <= endDate).map(d => {
      const truckWaybills = waybills.filter(w => w.dispatchId === d.id);
      const totalW = truckWaybills.reduce((sum, w) => sum + w.weight, 0);
      const totalV = truckWaybills.reduce((sum, w) => sum + (w.calculatedValue || 0), 0);
      const avgPrice = totalW > 0 ? totalV / totalW : 0;
      
      return {
        dispatch: d,
        waybillCount: truckWaybills.length,
        totalWeight: totalW,
        totalValue: totalV,
        avgPrice: avgPrice
      };
    });
  };

  const truckGroups = getTruckGroups();

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center">
          <Calculator className="mr-2 text-blue-600" /> 产值与整车均价核算
        </h2>
        
        <div className="flex flex-col md:flex-row items-end space-y-4 md:space-y-0 md:space-x-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">开始日期</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input 
                type="date" 
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="pl-10 pr-4 py-2 border rounded-lg focus:ring-blue-500 outline-none" 
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">结束日期</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input 
                type="date" 
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="pl-10 pr-4 py-2 border rounded-lg focus:ring-blue-500 outline-none" 
              />
            </div>
          </div>
          <button 
            onClick={handleCalculate}
            className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium shadow-sm"
          >
            执行核算
          </button>
        </div>
      </div>

      {calculated && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 animate-fade-in">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-slate-800">整车核算结果 (表4预览)</h3>
            <span className="text-sm text-slate-500">共 {truckGroups.length} 条调度记录</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
                <tr>
                  <th className="p-3">调度日期</th>
                  <th className="p-3">车牌号</th>
                  <th className="p-3">司机</th>
                  <th className="p-3 text-right">运单数</th>
                  <th className="p-3 text-right">总重量 (吨)</th>
                  <th className="p-3 text-right">总产值 (元)</th>
                  <th className="p-3 text-right text-blue-700">整车均价 (元/吨)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {truckGroups.map((g, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="p-3">{g.dispatch.dispatchDate}</td>
                    <td className="p-3 font-medium">{g.dispatch.truckNo}</td>
                    <td className="p-3 text-slate-600">{g.dispatch.driverName}</td>
                    <td className="p-3 text-right">{g.waybillCount}</td>
                    <td className="p-3 text-right font-mono">{g.totalWeight.toFixed(3)}</td>
                    <td className="p-3 text-right font-mono text-emerald-600 font-bold">{g.totalValue.toLocaleString('zh-CN', {minimumFractionDigits: 2})}</td>
                    <td className="p-3 text-right font-mono font-bold text-blue-600">{g.avgPrice.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100 font-bold">
                 <tr>
                   <td colSpan={5} className="p-3 text-right">合计:</td>
                   <td className="p-3 text-right">
                     {truckGroups.reduce((acc, g) => acc + g.totalValue, 0).toLocaleString('zh-CN', {style: 'currency', currency: 'CNY'})}
                   </td>
                   <td></td>
                 </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ValueCalculation;