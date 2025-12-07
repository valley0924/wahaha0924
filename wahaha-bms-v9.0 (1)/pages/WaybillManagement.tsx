
import React, { useContext, useState } from 'react';
import { AppContext } from '../App';
import { Search, Trash2, FileText, Download } from 'lucide-react';

const WaybillManagement: React.FC = () => {
  const context = useContext(AppContext);
  const [searchTerm, setSearchTerm] = useState('');

  if (!context) return null;
  const { waybills, setWaybills } = context;

  const filteredWaybills = waybills.filter(w => 
    w.transportId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.deliveryOrderNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.routeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (w.driverName && w.driverName.includes(searchTerm))
  );

  const handleDelete = (id: string) => {
    if (confirm('确定要删除这条运单数据吗？此操作不可恢复。')) {
      setWaybills(prev => prev.filter(w => w.id !== id));
    }
  };

  const totalWeight = filteredWaybills.reduce((sum, w) => sum + w.weight, 0);

  // Define columns structure for easier rendering
  const columns = [
    { header: "序号", width: "w-16", field: "index" },
    { header: "当前状态", width: "w-24", field: "status" },
    { header: "交货单", width: "w-28", field: "deliveryOrderNo" },
    { header: "交货行项", width: "w-24", field: "deliveryItemNo" },
    { header: "r3送货单", width: "w-28", field: "r3DeliveryNo" },
    { header: "订单号", width: "w-28", field: "orderNo" },
    { header: "运输单号", width: "w-28", field: "transportId" },
    { header: "公司名称", width: "w-32", field: "companyName" },
    { header: "二次调度", width: "w-24", field: "secondaryDispatch" },
    { header: "调度时间", width: "w-28", field: "dispatchTime" },
    { header: "是否指派", width: "w-24", field: "isAssigned" },
    { header: "路线代码", width: "w-24", field: "routeCode" },
    { header: "路线描述", width: "w-32", field: "routeDescription" },
    { header: "终点", width: "w-32", field: "destination" },
    { header: "产品名称", width: "w-32", field: "productName" },
    { header: "仓库名称", width: "w-32", field: "warehouseName" },
    { header: "客户描述", width: "w-32", field: "customerDescription" },
    { header: "客户电话", width: "w-28", field: "customerPhone" },
    { header: "客户地址", width: "w-40", field: "customerAddress" },
    { header: "市场", width: "w-24", field: "market" },
    { header: "计划发货时间", width: "w-32", field: "plannedDeliveryTime" },
    { header: "计划发货重量", width: "w-28", field: "plannedWeight" },
    { header: "计划发货件数", width: "w-28", field: "plannedQuantity" },
    { header: "发货数量", width: "w-24", field: "quantity" },
    { header: "发货重量", width: "w-24", field: "weight" },
    { header: "成本创建日期", width: "w-32", field: "costCreationDate" },
    { header: "带板标记", width: "w-24", field: "palletMark" },
    { header: "出库类型", width: "w-24", field: "outboundType" },
    { header: "指派司机代码", width: "w-32", field: "assignedDriverCode" },
    { header: "司机代码", width: "w-24", field: "driverCode" },
    { header: "司机姓名", width: "w-24", field: "driverName" },
    { header: "司机手机", width: "w-28", field: "driverPhone" },
    { header: "车牌号", width: "w-24", field: "truckNo" },
    { header: "发货过账日期", width: "w-32", field: "shippingPostDate" },
    { header: "提货确认日期", width: "w-32", field: "pickupConfirmDate" },
    { header: "理论里程", width: "w-24", field: "theoreticalDistance" },
    { header: "最晚到达日期", width: "w-32", field: "latestArrivalDate" },
    { header: "送达时间", width: "w-24", field: "arrivalDate" },
    { header: "送达异常原因", width: "w-40", field: "arrivalExceptionReason" },
    { header: "送达异常备注", width: "w-40", field: "arrivalExceptionNote" },
    { header: "实际送达日期", width: "w-32", field: "actualArrivalDate" },
    { header: "送达偏移天数", width: "w-24", field: "arrivalOffsetDays" },
    { header: "压车标记", width: "w-24", field: "detentionMark" },
    { header: "卸货时间", width: "w-24", field: "unloadingTime" },
    { header: "回单时间", width: "w-32", field: "receiptTime" },
    { header: "操作", width: "w-20", field: "action" }
  ];

  return (
    <div className="space-y-6 h-[calc(100vh-140px)] flex flex-col">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 flex-shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">运单数据管理</h2>
          <p className="text-sm text-slate-500 mt-1">查看和管理已导入系统的所有运单明细</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg text-sm font-medium">
            显示 {filteredWaybills.length} 条记录 | 总重 {totalWeight.toFixed(3)} 吨
          </div>
          <button className="flex items-center space-x-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Download size={18} />
            <span>导出Excel</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 flex-shrink-0">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="搜索运输单号、交货单、司机或路线..." 
              className="pl-10 pr-4 py-2 w-full border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Table Container with Horizontal Scroll */}
        <div className="flex-1 overflow-auto">
          <table className="text-sm text-left border-collapse w-max min-w-full">
            <thead className="bg-slate-50 text-slate-500 font-medium sticky top-0 z-10 shadow-sm">
              <tr>
                {columns.map((col, idx) => (
                   <th key={idx} className={`p-4 border-b border-r border-slate-200 last:border-r-0 whitespace-nowrap bg-slate-50 ${col.width}`}>
                     {col.header}
                   </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredWaybills.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="p-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center">
                      <FileText size={48} className="mb-4 opacity-20" />
                      <p>暂无符合条件的运单数据</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredWaybills.map((w, index) => (
                  <tr key={w.id} className="hover:bg-slate-50 transition-colors group odd:bg-white even:bg-slate-50/30">
                    <td className="p-4 border-r border-slate-100 text-slate-400">{index + 1}</td>
                    <td className="p-4 border-r border-slate-100">{w.status}</td>
                    <td className="p-4 border-r border-slate-100 font-medium text-slate-700">{w.deliveryOrderNo}</td>
                    <td className="p-4 border-r border-slate-100">{w.deliveryItemNo}</td>
                    <td className="p-4 border-r border-slate-100">{w.r3DeliveryNo}</td>
                    <td className="p-4 border-r border-slate-100">{w.orderNo}</td>
                    <td className="p-4 border-r border-slate-100 font-mono text-blue-600">{w.transportId}</td>
                    <td className="p-4 border-r border-slate-100 truncate max-w-xs" title={w.companyName}>{w.companyName}</td>
                    <td className="p-4 border-r border-slate-100">{w.secondaryDispatch}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.dispatchTime}</td>
                    <td className="p-4 border-r border-slate-100">{w.isAssigned}</td>
                    <td className="p-4 border-r border-slate-100">{w.routeCode}</td>
                    <td className="p-4 border-r border-slate-100 truncate max-w-xs">{w.routeDescription}</td>
                    <td className="p-4 border-r border-slate-100 truncate max-w-xs">{w.destination}</td>
                    <td className="p-4 border-r border-slate-100 truncate max-w-xs">{w.productName}</td>
                    <td className="p-4 border-r border-slate-100">{w.warehouseName}</td>
                    <td className="p-4 border-r border-slate-100 truncate max-w-xs">{w.customerDescription}</td>
                    <td className="p-4 border-r border-slate-100">{w.customerPhone}</td>
                    <td className="p-4 border-r border-slate-100 truncate max-w-xs" title={w.customerAddress}>{w.customerAddress}</td>
                    <td className="p-4 border-r border-slate-100">{w.market}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.plannedDeliveryTime}</td>
                    <td className="p-4 border-r border-slate-100 text-right">{w.plannedWeight}</td>
                    <td className="p-4 border-r border-slate-100 text-right">{w.plannedQuantity}</td>
                    <td className="p-4 border-r border-slate-100 text-right">{w.quantity}</td>
                    <td className="p-4 border-r border-slate-100 text-right font-bold">{w.weight}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.costCreationDate}</td>
                    <td className="p-4 border-r border-slate-100">{w.palletMark}</td>
                    <td className="p-4 border-r border-slate-100">{w.outboundType}</td>
                    <td className="p-4 border-r border-slate-100">{w.assignedDriverCode}</td>
                    <td className="p-4 border-r border-slate-100">{w.driverCode}</td>
                    <td className="p-4 border-r border-slate-100">{w.driverName}</td>
                    <td className="p-4 border-r border-slate-100">{w.driverPhone}</td>
                    <td className="p-4 border-r border-slate-100 font-medium text-emerald-600">{w.truckNo}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.shippingPostDate}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.pickupConfirmDate}</td>
                    <td className="p-4 border-r border-slate-100">{w.theoreticalDistance}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.latestArrivalDate}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.arrivalDate}</td>
                    <td className="p-4 border-r border-slate-100 text-red-500 truncate max-w-xs" title={w.arrivalExceptionReason}>{w.arrivalExceptionReason}</td>
                    <td className="p-4 border-r border-slate-100 truncate max-w-xs" title={w.arrivalExceptionNote}>{w.arrivalExceptionNote}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.actualArrivalDate}</td>
                    <td className="p-4 border-r border-slate-100">{w.arrivalOffsetDays}</td>
                    <td className="p-4 border-r border-slate-100">{w.detentionMark}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.unloadingTime}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.receiptTime}</td>
                    <td className="p-4 text-center sticky right-0 bg-white group-hover:bg-slate-50 border-l border-slate-200 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.1)]">
                      <button 
                        onClick={() => handleDelete(w.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="删除记录"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default WaybillManagement;
