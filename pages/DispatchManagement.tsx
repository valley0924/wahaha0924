import React, { useState, useContext } from 'react';
import { AppContext } from '../App';
import { Waybill, DispatchRecord, CargoStatus, DamageHandling, ReceiptStatus } from '../types';
import { Search, Truck, Save, X } from 'lucide-react';

const DispatchManagement: React.FC = () => {
  const context = useContext(AppContext);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedWaybills, setSelectedWaybills] = useState<string[]>([]);
  const [currentRecord, setCurrentRecord] = useState<Partial<DispatchRecord>>({});
  
  // Filter state
  const [search, setSearch] = useState('');

  if (!context) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-500">正在加载数据...</p>
        </div>
      </div>
    );
  }
  
  const { waybills, setWaybills, dispatches, setDispatches } = context;

  // 确保数据数组存在
  const safeWaybills = Array.isArray(waybills) ? waybills : [];
  const safeDispatches = Array.isArray(dispatches) ? dispatches : [];

  // Filter waybills that are NOT dispatched yet
  const pendingWaybills = safeWaybills.filter(w => !w.dispatchId && (w.transportId && w.transportId.includes(search) || (w.routeCode && w.routeCode.includes(search))));

  const handleCreateDispatch = () => {
    if (selectedWaybills.length === 0) {
      alert("请至少选择一个运单");
      return;
    }
    
    // Calculate totals
    const selectedData = waybills.filter(w => selectedWaybills.includes(w.id));
    const totalW = selectedData.reduce((acc, curr) => acc + (parseFloat(curr.weight) || 0), 0);

    // Auto-fill from first waybill if available
    const firstW = selectedData[0];

    setCurrentRecord({
      dispatchDate: firstW.dispatchTime || new Date().toISOString().split('T')[0],
      truckNo: firstW.truckNo || '',
      driverName: firstW.driverName || '',
      driverPhone: firstW.driverPhone || '',
      isSecondaryDispatch: false,
      cargoStatus: CargoStatus.NORMAL,
      damageHandling: DamageHandling.NONE,
      deductionAmount: 0,
      receiptStatus: ReceiptStatus.NOT_RETRIEVED,
      totalWeight: totalW,
      // 新的支付字段（4个固定字段）
      huodaiAmount: 0,
      cashAmount: 0,
      oilcardAmount: 0,
      otherAmount: 0,
      totalFreight: 0,
      // 回单相关
      receiptForm: '',
      depositAmount: 200
    });
    setIsModalOpen(true);
  };

  const handleSaveDispatch = () => {
    if (!currentRecord.truckNo || !currentRecord.driverName) {
      alert("请填写车牌号和司机姓名");
      return;
    }

    // Calculate total freight from 4 payment fields
    const totalFreight = 
      (parseFloat(currentRecord.huodaiAmount) || 0) + 
      (parseFloat(currentRecord.cashAmount) || 0) + 
      (parseFloat(currentRecord.oilcardAmount) || 0) + 
      (parseFloat(currentRecord.otherAmount) || 0);

    if (totalFreight <= 0) {
      alert("总运费必须大于 0 元");
      return;
    }

    if (!currentRecord.receiptForm) {
      alert("请选择回单形式");
      return;
    }

    if (currentRecord.depositAmount === undefined || currentRecord.depositAmount < 0) {
      alert("请填写有效的保证金金额");
      return;
    }

    const newDispatchId = `DP${Date.now()}`;
    const newRecord = { 
      ...currentRecord, 
      id: newDispatchId,
      totalFreight
    } as DispatchRecord;
    
    // Update State - 使用安全的数组
    setDispatches([...safeDispatches, newRecord]);
    
    // Update Waybills linking
    const updatedWaybills = safeWaybills.map(w => 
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

  // Calculate total freight in real-time
  const totalFreight = 
    (parseFloat(currentRecord.huodaiAmount) || 0) + 
    (parseFloat(currentRecord.cashAmount) || 0) + 
    (parseFloat(currentRecord.oilcardAmount) || 0) + 
    (parseFloat(currentRecord.otherAmount) || 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">车辆调度管理</h2>
        <button 
          onClick={handleCreateDispatch}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center shadow-sm"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          生成调度记录
        </button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-600 font-medium">已生成调度记录</p>
          <p className="text-3xl font-bold text-blue-700 mt-2">{safeDispatches.length}</p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-4">
          <p className="text-sm text-green-600 font-medium">已调度运单</p>
          <p className="text-3xl font-bold text-green-700 mt-2">{safeWaybills.filter(w => w.dispatchId).length}</p>
        </div>
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200 rounded-lg p-4">
          <p className="text-sm text-yellow-600 font-medium">待调度运单</p>
          <p className="text-3xl font-bold text-yellow-700 mt-2">{safeWaybills.filter(w => !w.dispatchId).length}</p>
        </div>
      </div>

      {/* 待调度列表 */}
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
                    <td className="p-3 text-right font-mono">{parseFloat(w.weight).toFixed(3)}</td>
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

      {/* 已生成的调度记录详情 */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
          <Truck size={20} className="mr-2 text-blue-600" /> 
          已生成的调度记录 ({dispatches.length})
        </h3>

        {safeDispatches.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <p>暂无调度记录。请在上方选择运单并点击"生成调度记录"</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 font-medium">
                <tr>
                  <th className="p-3">调度单号</th>
                  <th className="p-3">调度日期</th>
                  <th className="p-3">车牌号</th>
                  <th className="p-3">司机姓名</th>
                  <th className="p-3">联系电话</th>
                  <th className="p-3 text-right">总重量 (吨)</th>
                  <th className="p-3 text-right">总运费 (元)</th>
                  <th className="p-3">回单形式</th>
                  <th className="p-3">保证金 (元)</th>
                  <th className="p-3">关联运单数</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {safeDispatches.map(d => {
                  const relatedWaybills = safeWaybills.filter(w => w.dispatchId === d.id);
                  return (
                    <tr key={d.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3 font-mono text-blue-600">{d.id}</td>
                      <td className="p-3 text-slate-600">{d.dispatchDate}</td>
                      <td className="p-3 font-bold text-emerald-600">{d.truckNo}</td>
                      <td className="p-3 text-slate-700">{d.driverName}</td>
                      <td className="p-3 text-slate-600">{d.driverPhone || '-'}</td>
                      <td className="p-3 text-right font-mono">{(parseFloat(d.totalWeight) || 0).toFixed(3)}</td>
                      <td className="p-3 text-right font-bold text-amber-600">{(parseFloat(d.totalFreight) || 0).toFixed(2)}</td>
                      <td className="p-3 text-sm text-slate-700">{d.receiptForm || '-'}</td>
                      <td className="p-3 text-right font-mono">{d.depositAmount || '0'}</td>
                      <td className="p-3 text-center font-medium">{relatedWaybills.length}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 调度信息录入弹窗 */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl p-6 overflow-y-auto max-h-[95vh]">
            <div className="flex justify-between items-center mb-6 border-b pb-4">
              <h3 className="text-xl font-bold text-slate-800 flex items-center">
                <Truck className="mr-2 text-blue-600" /> 调度信息录入
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>

            {/* 关联的运单信息（只读） */}
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="text-sm font-bold text-blue-800 mb-3">关联运单信息</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                {safeWaybills
                  .filter(w => selectedWaybills.includes(w.id))
                  .slice(0, 4)
                  .map(w => (
                    <div key={w.id}>
                      <p className="text-slate-600 text-xs">运输单号</p>
                      <p className="font-mono text-blue-700 font-semibold">{w.transportId || '-'}</p>
                    </div>
                  ))}
              </div>
              <p className="text-xs text-slate-500 mt-2">共 {selectedWaybills.length} 条运单</p>
            </div>

            {/* 基础信息 */}
            <div className="space-y-6">
              {/* 车辆与司机信息 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">车牌号 <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    className="w-full border border-slate-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    value={currentRecord.truckNo || ''}
                    onChange={e => setCurrentRecord({...currentRecord, truckNo: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">司机姓名 <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    className="w-full border border-slate-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    value={currentRecord.driverName || ''}
                    onChange={e => setCurrentRecord({...currentRecord, driverName: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">联系电话</label>
                  <input 
                    type="text" 
                    className="w-full border border-slate-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    value={currentRecord.driverPhone || ''}
                    onChange={e => setCurrentRecord({...currentRecord, driverPhone: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">指配日期</label>
                  <input 
                    type="date" 
                    className="w-full border border-slate-300 p-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    value={currentRecord.dispatchDate || ''}
                    onChange={e => setCurrentRecord({...currentRecord, dispatchDate: e.target.value})}
                  />
                </div>
              </div>

              {/* 支付方式（运费）模块 - 4个固定字段 */}
              <div className="border border-amber-200 bg-amber-50 p-4 rounded-lg">
                <h4 className="text-sm font-bold text-amber-800 mb-4">支付方式（运费）</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">货代平台</label>
                    <div className="relative">
                      <input 
                        type="number" 
                        className="w-full border border-slate-300 p-2 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                        placeholder="0.00"
                        value={currentRecord.huodaiAmount || 0}
                        onChange={e => setCurrentRecord({...currentRecord, huodaiAmount: parseFloat(e.target.value) || 0})}
                      />
                      <span className="absolute right-3 top-2.5 text-slate-500 text-sm">元</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">现金</label>
                    <div className="relative">
                      <input 
                        type="number" 
                        className="w-full border border-slate-300 p-2 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                        placeholder="0.00"
                        value={currentRecord.cashAmount || 0}
                        onChange={e => setCurrentRecord({...currentRecord, cashAmount: parseFloat(e.target.value) || 0})}
                      />
                      <span className="absolute right-3 top-2.5 text-slate-500 text-sm">元</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">油卡</label>
                    <div className="relative">
                      <input 
                        type="number" 
                        className="w-full border border-slate-300 p-2 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                        placeholder="0.00"
                        value={currentRecord.oilcardAmount || 0}
                        onChange={e => setCurrentRecord({...currentRecord, oilcardAmount: parseFloat(e.target.value) || 0})}
                      />
                      <span className="absolute right-3 top-2.5 text-slate-500 text-sm">元</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">其他</label>
                    <div className="relative">
                      <input 
                        type="number" 
                        className="w-full border border-slate-300 p-2 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                        placeholder="0.00"
                        value={currentRecord.otherAmount || 0}
                        onChange={e => setCurrentRecord({...currentRecord, otherAmount: parseFloat(e.target.value) || 0})}
                      />
                      <span className="absolute right-3 top-2.5 text-slate-500 text-sm">元</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-3 rounded border border-amber-200">
                  <p className="text-sm text-slate-600">总运费：<span className="text-lg font-bold text-amber-700">{totalFreight.toFixed(2)} 元</span></p>
                </div>
              </div>

              {/* 保证金模块 */}
              <div className="border border-purple-200 bg-purple-50 p-4 rounded-lg">
                <h4 className="text-sm font-bold text-purple-800 mb-3">保证金</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">保证金 <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <input 
                        type="number" 
                        className="w-full border border-slate-300 p-2 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                        value={currentRecord.depositAmount || 0}
                        onChange={e => setCurrentRecord({...currentRecord, depositAmount: parseFloat(e.target.value) || 0})}
                      />
                      <span className="absolute right-3 top-2.5 text-slate-500 text-sm">元</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">默认值：200 元</p>
                  </div>
                </div>
              </div>

              {/* 回单管理模块 */}
              <div className="border border-green-200 bg-green-50 p-4 rounded-lg">
                <h4 className="text-sm font-bold text-green-800 mb-3">回单管理</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">回单形式 <span className="text-red-500">*</span></label>
                    <select 
                      className="w-full border border-slate-300 p-2 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                      value={currentRecord.receiptForm || ''}
                      onChange={e => setCurrentRecord({...currentRecord, receiptForm: e.target.value})}
                    >
                      <option value="">请选择...</option>
                      <option value="司机快递寄回">司机快递寄回</option>
                      <option value="货主快递寄回">货主快递寄回</option>
                      <option value="统一提供验收单">统一提供验收单</option>
                      <option value="其他">其他</option>
                    </select>
                  </div>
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
