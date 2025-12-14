import React, { useContext, useState } from 'react';
import { AppContext } from '../App';
import { Search, Trash2, FileText, Download, Plus } from 'lucide-react';
import { waybillApi } from '../services/apiService';

const WaybillManagement: React.FC = () => {
  const context = useContext(AppContext);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  // 添加数据加载状态检查
  if (!context) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-500">正在加载运单数据...</p>
        </div>
      </div>
    );
  }

  const { waybills, setWaybills } = context;
  
  // 改进加载状态判断逻辑 - 确保数组存在
  if (!Array.isArray(waybills)) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-500">正在加载运单数据...</p>
        </div>
      </div>
    );
  }

  // 添加数据日志 - 改进调试信息
  console.log('📊 运单数据状态:', { 
    isArray: Array.isArray(waybills), 
    length: waybills.length,
    firstItem: waybills.length > 0 ? waybills[0].transportId : null 
  });
  
  if (waybills.length > 0) {
    console.log('📋 运单数据:', waybills);
    console.log('📊 运单数量:', waybills.length);
    console.log('📋 运单数据示例:', waybills[0]);
  } else {
    console.log('❌ 没有运单数据');
  }

  const filteredWaybills = waybills.filter(w => 
    w.transportId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.deliveryOrderNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.routeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (w.driverName && w.driverName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleDelete = async (id: string) => {
    if (confirm('确定要删除这条运单数据吗？此操作不可恢复。')) {
      try {
        setLoading(true);
        const response = await waybillApi.deleteWaybill(id);
        
        if (response.success) {
          // 从本地状态中移除已删除的运单
          setWaybills(prev => prev.filter(w => w.id !== id));
          alert('运单删除成功');
        } else {
          alert(`删除失败: ${response.message}`);
        }
      } catch (error) {
        console.error('删除运单失败:', error);
        alert('删除失败，请检查网络连接或后端服务状态');
      } finally {
        setLoading(false);
      }
    }
  };

  // --- Selection + Modal state for 添加信息 ---
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  // image preview modal
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // form fields
  const today = new Date();
  const toInputDate = (d: Date) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };
  const toDisplayDate = (d: Date) => `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;

  const [receiptDate, setReceiptDate] = useState<string>(toInputDate(today));
  const [receiptStatus, setReceiptStatus] = useState<string>('已提交');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  
  // New fields for V9.0 - 货损处理与快递费代扣
  const [cargoHasDamage, setCargoHasDamage] = useState<boolean>(false); // 货损判断
  const [cargoDamageDeductTarget, setCargoDamageDeductTarget] = useState<string>('司机运费扣除'); // 扣款对象
  const [cargoDamageAmount, setCargoDamageAmount] = useState<string>(''); // 货损金额
  const [receiptExpressFee, setReceiptExpressFee] = useState<string>(''); // 快递费

  const handleRowClick = (id: string) => {
    setSelectedId(prev => (prev === id ? null : id));
  };

  const openModal = () => {
    if (!selectedId) return;
    // reset form to defaults
    setReceiptDate(toInputDate(new Date()));
    setReceiptStatus('已提交');
    setReceiptFile(null);
    setReceiptPreview(null);
    setFormError(null);
    setCargoHasDamage(false);
    setCargoDamageDeductTarget('司机运费扣除');
    setCargoDamageAmount('');
    setReceiptExpressFee('');
    setShowModal(true);
  };

  const openModalFor = (id: string) => {
    // open modal for specific id immediately
    setSelectedId(id);
    setReceiptDate(toInputDate(new Date()));
    setReceiptStatus('已提交');
    setReceiptFile(null);
    setReceiptPreview(null);
    setFormError(null);
    setCargoHasDamage(false);
    setCargoDamageDeductTarget('司机运费扣除');
    setCargoDamageAmount('');
    setReceiptExpressFee('');
    setShowModal(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (!f) return setReceiptFile(null);
    const allowed = ['image/jpeg', 'image/jpg', 'image/png'];
    const maxBytes = 5 * 1024 * 1024; // 5MB
    if (!allowed.includes(f.type)) {
      setFormError('仅支持 JPG/PNG 格式图片');
      return;
    }
    if (f.size > maxBytes) {
      setFormError('文件过大，上传图片大小不能超过 5MB');
      return;
    }
    setFormError(null);
    setReceiptFile(f);
    const url = URL.createObjectURL(f);
    setReceiptPreview(url);
  };

  const handleSubmitInfo = async () => {
    if (!selectedId) {
      setFormError('请先选择一条运单记录');
      return;
    }
    if (!receiptDate || !receiptStatus) {
      setFormError('请填写所有必填字段');
      return;
    }
    if (!receiptFile) {
      setFormError('请上传回单图片（最多 5MB，JPG/PNG）');
      return;
    }
    
    // Validate cargo damage amount if damage is selected
    if (cargoHasDamage) {
      const dmgAmt = parseFloat(cargoDamageAmount);
      if (!cargoDamageAmount || isNaN(dmgAmt) || dmgAmt <= 0) {
        setFormError('若选择有货损，货损金额为必填项且必须 > 0');
        return;
      }
    }
    
    // Validate express fee (optional but must be >= 0 if provided)
    if (receiptExpressFee) {
      const fee = parseFloat(receiptExpressFee);
      if (isNaN(fee) || fee < 0) {
        setFormError('快递费金额必须是有效数字且 >= 0');
        return;
      }
    }

    try {
      setLoading(true);
      
      // 准备回单数据
      const receiptData = {
        receiptDate,
        receiptStatus,
        receiptImageName: receiptFile?.name || null,
        receiptImageUrl: receiptPreview || null,
        cargoHasDamage,
        cargoDamageDeductTarget: cargoHasDamage ? cargoDamageDeductTarget : null,
        cargoDamageAmount: cargoHasDamage ? parseFloat(cargoDamageAmount) : null,
        receiptExpressFee: receiptExpressFee ? parseFloat(receiptExpressFee) : null,
      };

      // 调用API更新回单信息
      const response = await waybillApi.updateReceiptInfo(selectedId, receiptData);
      
      if (response.success) {
        // 更新本地状态
        setWaybills(prev => prev.map(w => {
          if (w.id !== selectedId) return w;
          return {
            ...w,
            receiptDate: receiptDate,
            receiptDateDisplay: (() => {
              const d = new Date(receiptDate);
              return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
            })(),
            receiptStatus,
            receiptImageName: receiptFile?.name || null,
            receiptImageUrl: receiptPreview || null,
            cargoHasDamage,
            cargoDamageDeductTarget: cargoHasDamage ? cargoDamageDeductTarget : undefined,
            cargoDamageAmount: cargoHasDamage ? parseFloat(cargoDamageAmount) : undefined,
            receiptExpressFee: receiptExpressFee ? parseFloat(receiptExpressFee) : undefined,
          };
        }));

        setShowModal(false);
        alert('回单信息已保存');
      } else {
        alert(`保存失败: ${response.message}`);
      }
    } catch (error) {
      console.error('保存回单信息失败:', error);
      alert('保存失败，请检查网络连接或后端服务状态');
    } finally {
      setLoading(false);
    }
  };

  const totalWeight = filteredWaybills.reduce((sum, w) => sum + (parseFloat(w.weight) || 0), 0);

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
    { header: "指派司机时间", width: "w-32", field: "assignedDriverTime" },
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
    { header: "回单日期", width: "w-32", field: "receiptDate" },
    { header: "回单状态", width: "w-24", field: "receiptStatus" },
    { header: "回单图片", width: "w-24", field: "receiptImage" },
    { header: "汇总取价(元/吨)", width: "w-32", field: "summaryUnitPrice" },
    { header: "单单产值(元)", width: "w-28", field: "singleProductValue" },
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
          <button
            onClick={openModal}
            disabled={!selectedId}
            className={`flex items-center space-x-2 ml-2 px-4 py-2 rounded-lg transition-colors ${selectedId ? 'text-green-600 hover:bg-green-50 bg-white border border-slate-300' : 'text-slate-300 bg-slate-50 border border-slate-100 cursor-not-allowed'}`}
            title={selectedId ? '为选中运单添加回单信息' : '请先在表格中选择一条运单'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            <span>添加信息</span>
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
                  <tr key={w.id}
                      onClick={() => handleRowClick(w.id)}
                      className={`hover:bg-slate-50 transition-colors group odd:bg-white even:bg-slate-50/30 ${selectedId === w.id ? 'ring-2 ring-blue-200 bg-blue-50/40' : ''}`}
                      style={{ cursor: 'pointer' }}
                  >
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
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.assignedDriverTime}</td>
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
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">{w.receiptDateDisplay || '-'}</td>
                    <td className="p-4 border-r border-slate-100 whitespace-nowrap">
                      {w.receiptStatus ? (
                        <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">{w.receiptStatus}</span>
                      ) : '-'}
                    </td>
                    <td className="p-4 border-r border-slate-100 text-center">
                      {w.receiptImageUrl ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setPreviewImage(w.receiptImageUrl); }}
                          className="text-blue-600 hover:text-blue-800 underline text-sm"
                        >
                          查看
                        </button>
                      ) : '-'}
                    </td>
                    {/* V10.0 新增：汇总取价和单单产值 */}
                    <td className="p-4 border-r border-slate-100 text-right font-bold">
                      {w.summaryUnitPrice !== undefined ? (
                        <span className="text-blue-600">¥{parseFloat(w.summaryUnitPrice).toFixed(2)}</span>
                      ) : (
                        <span className="text-red-500 text-xs">无匹配价格</span>
                      )}
                    </td>
                    <td className="p-4 border-r border-slate-100 text-right font-bold">
                      {w.singleProductValue !== undefined ? (
                        <span className="text-green-600">¥{parseFloat(w.singleProductValue).toFixed(2)}</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="p-4 text-center sticky right-0 bg-white group-hover:bg-slate-50 border-l border-slate-200 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.1)]">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); openModalFor(w.id); }}
                          className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="添加回单信息"
                        >
                          <Plus size={16} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDelete(w.id); }}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="删除记录"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      {/* Modal for 添加信息 */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl w-full max-w-2xl mx-4 shadow-lg border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white">
              <h3 className="text-lg font-medium">添加回单信息</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">关闭</button>
            </div>
            <div className="p-4 space-y-5">
              {/* 基础回单信息 */}
              <div className="border border-blue-200 bg-blue-50 p-4 rounded-lg">
                <h4 className="text-sm font-bold text-blue-800 mb-3">基础回单信息</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-slate-600 mb-1">回单日期 <span className="text-red-500">*</span></label>
                    <input
                      type="date"
                      value={receiptDate}
                      onChange={(e) => setReceiptDate(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <p className="text-xs text-slate-400 mt-1">默认：{toDisplayDate(new Date(receiptDate))}</p>
                  </div>

                  <div>
                    <label className="block text-sm text-slate-600 mb-1">回单提交状态 <span className="text-red-500">*</span></label>
                    <select value={receiptStatus} onChange={(e) => setReceiptStatus(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none">
                      <option>已提交</option>
                      <option>未提交</option>
                      <option>部分提交</option>
                    </select>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-sm text-slate-600 mb-1">上传回单图片 <span className="text-red-500">*</span></label>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="w-full" />
                  <p className="text-xs text-slate-400 mt-1">支持格式：JPG/PNG；最大 5MB。上传后会生成预览。</p>
                  {receiptPreview && (
                    <div className="mt-2">
                      <img src={receiptPreview} alt="preview" className="max-h-40 rounded-md border border-slate-300" />
                    </div>
                  )}
                </div>
              </div>

              {/* 货损处理模块 */}
              <div className="border border-red-200 bg-red-50 p-4 rounded-lg">
                <h4 className="text-sm font-bold text-red-800 mb-3">货损处理</h4>
                
                <div className="space-y-3">
                  {/* 货损判断单选框 */}
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        type="radio" 
                        name="cargoHasDamage" 
                        value="no"
                        checked={!cargoHasDamage}
                        onChange={() => setCargoHasDamage(false)}
                        className="w-4 h-4 text-blue-600 border-slate-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">无货损</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        type="radio" 
                        name="cargoHasDamage" 
                        value="yes"
                        checked={cargoHasDamage}
                        onChange={() => setCargoHasDamage(true)}
                        className="w-4 h-4 text-blue-600 border-slate-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">有货损</span>
                    </label>
                  </div>

                  {/* 货损子字段 - 条件显示 */}
                  {cargoHasDamage && (
                    <div className="space-y-3 pl-4 border-l-2 border-red-300">
                      <div>
                        <label className="block text-sm text-slate-600 mb-1">货损扣款对象</label>
                        <select 
                          value={cargoDamageDeductTarget}
                          onChange={(e) => setCargoDamageDeductTarget(e.target.value)}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500 outline-none"
                        >
                          <option value="司机运费扣除">司机运费扣除</option>
                          <option value="代理商扣款">代理商扣款</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm text-slate-600 mb-1">货损金额 <span className="text-red-500">*</span></label>
                        <div className="relative">
                          <input 
                            type="number" 
                            placeholder="请输入货损金额" 
                            value={cargoDamageAmount}
                            onChange={(e) => setCargoDamageAmount(e.target.value)}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500 outline-none"
                            min="0"
                            step="0.01"
                          />
                          <span className="absolute right-3 top-2.5 text-slate-500 text-sm">元</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">必填，且必须大于 0</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 回单快递费代扣模块 */}
              <div className="border border-green-200 bg-green-50 p-4 rounded-lg">
                <h4 className="text-sm font-bold text-green-800 mb-3">回单快递费代扣</h4>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm text-slate-600 mb-1">快递费金额</label>
                    <div className="relative">
                      <input 
                        type="number" 
                        placeholder="请输入回单快递费" 
                        value={receiptExpressFee}
                        onChange={(e) => setReceiptExpressFee(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 outline-none"
                        min="0"
                        step="0.01"
                      />
                      <span className="absolute right-3 top-2.5 text-slate-500 text-sm">元</span>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-3">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      <span className="font-medium">代扣说明：</span>代扣快递费从司机运费中扣除
                    </p>
                  </div>
                </div>
              </div>

              {formError && <div className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg">{formError}</div>}

              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50">取消</button>
                <button onClick={handleSubmitInfo} className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700">保存并关闭</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 max-w-2xl w-full mx-4 max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-medium">回单图片预览</h3>
              <button onClick={() => setPreviewImage(null)} className="text-slate-400 hover:text-slate-700 text-2xl">×</button>
            </div>
            <div className="p-4 text-center">
              <img src={previewImage} alt="receipt" className="max-w-full max-h-[70vh] mx-auto rounded-lg" />
            </div>
            <div className="flex justify-end p-4 border-t">
              <button onClick={() => setPreviewImage(null)} className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200">关闭</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WaybillManagement;