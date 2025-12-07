
import React, { useState, useContext } from 'react';
import { AppContext } from '../App';
import { Waybill, DispatchRecord, CargoStatus, DamageHandling, ReceiptStatus } from '../types';
import { Plus, Search, Truck, Save, X } from 'lucide-react';

const DispatchManagement: React.FC = () => {
  const context = useContext(AppContext);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedWaybills, setSelectedWaybills] = useState<string[]>([]);
  const [currentRecord, setCurrentRecord] = useState<Partial<DispatchRecord>>({});
  
  // Filter state
  const [search, setSearch] = useState('');

  if (!context) return null;
  const { waybills, setWaybills, dispatches, setDispatches } = context;

  // Filter waybills that are NOT dispatched yet
  const pendingWaybills = waybills.filter(w => !w.dispatchId && (w.transportId.includes(search) || w.routeCode.includes(search)));

  const handleCreateDispatch = () => {
    if (selectedWaybills.length === 0) {
      alert("请至少选择一个运单");
      return;
    }
    
    // Calculate totals
    const selectedData = waybills.filter(w => selectedWaybills.includes(w.id));
    const totalW = selectedData.reduce((acc, curr) => acc + curr.weight, 0);

    // Auto-fill from first waybill if available
    const firstW = selectedData[0];

    setCurrentRecord({
      dispatchDate: firstW.dispatchTime || new Date().toISOString().split('T')[0], // Use existing dispatch time if imported
      truckNo: firstW.truckNo || '', // Auto-fill truck info from import
      driverName: firstW.driverName || '',
      driverPhone: firstW.driverPhone || '',
      isSecondaryDispatch: false,
      cargoStatus: CargoStatus.NORMAL,
      damageHandling: DamageHandling.NONE,
      deductionAmount: 0,
      receiptStatus: ReceiptStatus.NOT_RETRIEVED,
      totalWeight: totalW
    });
    setIsModalOpen(true);
  };

  const handleSaveDispatch = () => {
    if (!currentRecord.truckNo || !currentRecord.driverName) {
      alert("请填写车牌号和司机姓名");
      return;
    }

    // Logic Check: If damaged/lost and deduct from freight, amount is mandatory
    if (
      (currentRecord.cargoStatus === CargoStatus.DAMAGED || currentRecord.cargoStatus === CargoStatus.LOST) &&
      currentRecord.damageHandling === DamageHandling.DEDUCT_FREIGHT &&
      (!currentRecord.deductionAmount || currentRecord.deductionAmount <= 0)
    ) {
      alert("业务规则校验失败: 选择'从运费中扣除'时，必须填写有效的扣款金额。");
      return;
    }

    const newDispatchId = `DP${Date.now()}`;
    const newRecord = { ...currentRecord, id: newDispatchId } as DispatchRecord;
    
    // Update State
    setDispatches([...dispatches, newRecord]);
    
    // Update Waybills linking
    const updatedWaybills = waybills.map(w => 
      selectedWaybills.includes(w.id) ? { ...w, dispatchId: newDispatchId } : w
    );
    setWaybills(updatedWaybills);

    setIsModalOpen(false);
    setSelectedWaybills([]);
    setCurrentRecord({});
  };

  const toggleWaybillSelection = (id: string) => {
    setSelectedWaybills(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">车辆调度管理</h2>
        <button 
          onClick={handleCreateDispatch}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center shadow-sm"
        >
          <Plus size={18} className="mr-2" /> 生成调度记录
        </button>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center space-x-4 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="搜索运单号 / 路线..." 
              className="pl-10 pr-4 py-2 w-full border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="text-sm text-slate-500">已选: {selectedWaybills.length} 单</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium">
              <tr>
                <th className="p-3 w-10">
                  <input type="checkbox" disabled />
                </th>
                <th className="p-3">运输单号</th>
                <th className="p-3">交货单号</th>
                <th className="p-3">路线</th>
                <th className="p-3 text-right">重量 (吨)</th>
                <th className="p-3">司机/车辆</th>
                <th className="p-3">导入日期</th>
                <th className="p-3 text-center">状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pendingWaybills.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center text-slate-400">暂无待调度运单</td></tr>
              ) : (
                pendingWaybills.map(w => (
                  <tr key={w.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3">
                      <input 
                        type="checkbox" 
                        checked={selectedWaybills.includes(w.id)}
                        onChange={() => toggleWaybillSelection(w.id)}
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="p-3 font-medium text-slate-700">{w.transportId}</td>
                    <td className="p-3 text-slate-600">{w.deliveryOrderNo}</td>
                    <td className="p-3"><span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">{w.routeCode}</span></td>
                    <td className="p-3 text-right font-mono">{w.weight.toFixed(3)}</td>
                    <td className="p-3 text-slate-600 text-xs">
                      {w.driverName ? `${w.driverName} / ${w.truckNo}` : '-'}
                    </td>
                    <td className="p-3 text-slate-500">{w.importDate}</td>
                    <td className="p-3 text-center"><span className="text-yellow-600 bg-yellow-50 px-2 py-1 rounded-full text-xs">待调度</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispatch Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6 overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-6 border-b pb-4">
              <h3 className="text-xl font-bold text-slate-800 flex items-center">
                <Truck className="mr-2 text-blue-600" /> 调度信息录入
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              {/* Basic Info */}
              <div className="space-y-4 col-span-2 md:col-span-1">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">车牌号 <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    className="w-full border p-2 rounded-lg"
                    value={currentRecord.truckNo || ''}
                    onChange={e => setCurrentRecord({...currentRecord, truckNo: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">司机姓名 <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    className="w-full border p-2 rounded-lg"
                    value={currentRecord.driverName || ''}
                    onChange={e => setCurrentRecord({...currentRecord, driverName: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">联系电话</label>
                  <input 
                    type="text" 
                    className="w-full border p-2 rounded-lg"
                    value={currentRecord.driverPhone || ''}
                    onChange={e => setCurrentRecord({...currentRecord, driverPhone: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">指配日期</label>
                  <input 
                    type="date" 
                    className="w-full border p-2 rounded-lg"
                    value={currentRecord.dispatchDate}
                    onChange={e => setCurrentRecord({...currentRecord, dispatchDate: e.target.value})}
                  />
                </div>
              </div>

              {/* Status & Issues */}
              <div className="space-y-4 col-span-2 md:col-span-1 bg-red-50 p-4 rounded-lg border border-red-100">
                <h4 className="text-sm font-bold text-red-800 mb-2">异常与回单处理</h4>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">到货状态</label>
                  <select 
                    className="w-full border p-2 rounded-lg"
                    value={currentRecord.cargoStatus}
                    onChange={e => setCurrentRecord({...currentRecord, cargoStatus: e.target.value as CargoStatus})}
                  >
                    {Object.values(CargoStatus).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                {(currentRecord.cargoStatus === CargoStatus.DAMAGED || currentRecord.cargoStatus === CargoStatus.LOST) && (
                  <>
                    <div className="animate-fade-in">
                      <label className="block text-sm font-medium text-slate-700 mb-1">破损处理方式</label>
                      <select 
                        className="w-full border p-2 rounded-lg"
                        value={currentRecord.damageHandling}
                        onChange={e => setCurrentRecord({...currentRecord, damageHandling: e.target.value as DamageHandling})}
                      >
                         {Object.values(DamageHandling).map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    {currentRecord.damageHandling === DamageHandling.DEDUCT_FREIGHT && (
                      <div className="animate-fade-in">
                        <label className="block text-sm font-medium text-slate-700 mb-1">扣款金额 (必填)</label>
                        <input 
                          type="number" 
                          className="w-full border border-red-300 p-2 rounded-lg focus:ring-red-500"
                          placeholder="0.00"
                          value={currentRecord.deductionAmount}
                          onChange={e => setCurrentRecord({...currentRecord, deductionAmount: parseFloat(e.target.value)})}
                        />
                      </div>
                    )}
                  </>
                )}

                <div>
                   <label className="block text-sm font-medium text-slate-700 mb-1">回单状态</label>
                   <select 
                     className="w-full border p-2 rounded-lg"
                     value={currentRecord.receiptStatus}
                     onChange={e => setCurrentRecord({...currentRecord, receiptStatus: e.target.value as ReceiptStatus})}
                   >
                     {Object.values(ReceiptStatus).map(s => <option key={s} value={s}>{s}</option>)}
                   </select>
                </div>
              </div>
            </div>
            
            <div className="mt-6 flex justify-end space-x-3 pt-4 border-t">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                取消
              </button>
              <button 
                onClick={handleSaveDispatch}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
              >
                <Save size={18} className="mr-2" /> 确认保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DispatchManagement;
