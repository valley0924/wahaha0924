import React, { useState, useContext } from 'react';
import { AppContext } from '../App';
import { Upload, FileSpreadsheet, Check, AlertTriangle, X, FileText } from 'lucide-react';
import { Waybill } from '../types';
import * as XLSX from 'xlsx';

const ImportData: React.FC = () => {
  const context = useContext(AppContext);
  const [importType, setImportType] = useState<'waybill' | 'invoice'>('waybill');
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'complete'>('idle');
  const [duplicateAction, setDuplicateAction] = useState<'overwrite' | 'skip'>('skip');
  const [log, setLog] = useState<string[]>([]);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);

  // 导出JSON数据到文件的功能
  const exportToJSON = () => {
    if (!context?.waybills || context.waybills.length === 0) {
      alert('没有运单数据可导出');
      return;
    }

    const jsonData = JSON.stringify(context.waybills, null, 2);
    const blob = new Blob([jsonData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `waybills_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    alert(`已导出 ${context.waybills.length} 条运单数据到JSON文件`);
  };

  if (!context) return null;
  const { waybills, setWaybills } = context;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    const file = e.target.files[0];
    setUploadedFile(file.name);
    setStatus('analyzing');
    setLog([]);

    if (importType === 'waybill') {
      // 解析运单数据
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const data = event.target?.result as ArrayBuffer;
          const workbook = XLSX.read(new Uint8Array(data), { type: 'array' });
          const sheetNames = workbook.SheetNames;
          const logs: string[] = [];
          const newWaybills: Waybill[] = [];

          logs.push(`=== 检测到工作表: ${sheetNames.join(', ')} ===`);

          // 遍历所有工作表
          let totalRows = 0;
          sheetNames.forEach((sheetName, si) => {
            const worksheet = workbook.Sheets[sheetName];
            const rows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: null });
            logs.push(`\n=== 工作表[${si}]: '${sheetName}' 行数=${rows.length} ===`);
            
            // 记录列名
            if (rows.length > 0) {
              const colNames = Object.keys(rows[0]);
              logs.push(`列名: ${colNames.join(' | ')}`);
            }
            
            // 记录前 10 条用于调试
            rows.slice(0, 10).forEach((r, i) => {
              logs.push(`行${i + 1}: ${JSON.stringify(r)}`);
            });

            totalRows += rows.length;

            // 处理行数据：识别关键列
            rows.forEach((row, idx) => {
              try {
                const keys = Object.keys(row);
                
                // 提取关键字段 - 支持多种列名格式
                const transportId = String(row['运输单号'] || row['transportId'] || row[keys[0]] || '').trim();
                const routeCode = String(row['路线代码'] || row['线路代码'] || row[keys[1]] || '').trim();
                const weight = parseFloat(row['发货重量'] || row['weight'] || row[keys[3]] || '0');
                const quantity = parseInt(row['发货数量'] || row['quantity'] || row[keys[2]] || '0');

                if (!transportId) {
                  logs.push(`  ❌ 行${idx + 1}：跳过（无运输单号）`);
                  return;
                }

                // 构建 Waybill 对象 - 支持所有字段
                const newWaybill: Waybill = {
                  id: Math.random().toString(),
                  status: String(row['当前状态'] || row['status'] || '').trim() || '待处理',
                  deliveryOrderNo: String(row['交货单'] || row['deliveryOrderNo'] || '').trim(),
                  deliveryItemNo: String(row['交货单行项目'] || row['deliveryItemNo'] || '').trim(),
                  r3DeliveryNo: String(row['r3送货单'] || row['r3DeliveryNo'] || '').trim(),
                  orderNo: String(row['订单号'] || row['orderNo'] || '').trim(),
                  transportId,
                  companyName: String(row['公司名称'] || row['companyName'] || '').trim(),
                  secondaryDispatch: String(row['二次调度日期'] || row['secondaryDispatch'] || '').trim(),
                  dispatchTime: String(row['调度时间'] || row['dispatchTime'] || '').trim(),
                  isAssigned: String(row['是否指派到新小程序'] || row['isAssigned'] || '').trim(),
                  routeCode,
                  routeDescription: String(row['路线描述'] || row['routeDescription'] || '').trim(),
                  destination: String(row['终点'] || row['destination'] || '').trim(),
                  productName: String(row['产品名称'] || row['productName'] || '').trim(),
                  warehouseName: String(row['仓库名称'] || row['warehouseName'] || '').trim(),
                  customerDescription: String(row['客户描述'] || row['customerDescription'] || '').trim(),
                  customerPhone: String(row['客户电话'] || row['customerPhone'] || '').trim(),
                  customerAddress: String(row['客户地址'] || row['customerAddress'] || '').trim(),
                  market: String(row['市场'] || row['market'] || '').trim(),
                  plannedQuantity: parseFloat(String(row['计划发货数量'] || row['plannedQuantity'] || '0')),
                  plannedWeight: parseFloat(String(row['计划发货重量'] || row['plannedWeight'] || '0')),
                  plannedDeliveryTime: String(row['计划发货体积'] || row['plannedDeliveryTime'] || '').trim(),
                  quantity: parseInt(String(row['发货数量'] || row['quantity'] || '0')) || quantity,
                  weight: parseFloat(String(row['发货重量'] || row['weight'] || '0')) || weight,
                  costCreationDate: String(row['成本创建日期'] || row['costCreationDate'] || '').trim(),
                  palletMark: String(row['带板标记'] || row['palletMark'] || '').trim(),
                  outboundType: String(row['出库类型'] || row['outboundType'] || '').trim(),
                  assignedDriverCode: String(row['司机代码'] || row['assignedDriverCode'] || '').trim(),
                  assignedDriverTime: String(row['指派司机时间'] || row['assignedDriverTime'] || '').trim(),
                  driverCode: String(row['司机代码'] || row['driverCode'] || '').trim(),
                  driverName: String(row['司机姓名'] || row['driverName'] || '').trim(),
                  driverPhone: String(row['司机手机号码'] || row['driverPhone'] || '').trim(),
                  truckNo: String(row['车牌号'] || row['truckNo'] || '').trim(),
                  shippingPostDate: String(row['发货过账日期'] || row['shippingPostDate'] || '').trim(),
                  pickupConfirmDate: String(row['提货确认时间'] || row['pickupConfirmDate'] || '').trim(),
                  theoreticalDistance: String(row['理论里程小时'] || row['theoreticalDistance'] || '').trim(),
                  latestArrivalDate: String(row['最晚到达时间'] || row['latestArrivalDate'] || '').trim(),
                  arrivalDate: String(row['送达时间'] || row['arrivalDate'] || '').trim(),
                  arrivalExceptionReason: String(row['送达异常原因'] || row['arrivalExceptionReason'] || '').trim(),
                  arrivalExceptionNote: String(row['送达异常说明'] || row['arrivalExceptionNote'] || '').trim(),
                  actualArrivalDate: String(row['实际送达地址'] || row['actualArrivalDate'] || '').trim(),
                  arrivalOffsetDays: String(row['送达偏移距离（千米）'] || row['arrivalOffsetDays'] || '').trim(),
                  detentionMark: String(row['压车标记'] || row['detentionMark'] || '').trim(),
                  unloadingTime: String(row['卸货时间'] || row['unloadingTime'] || '').trim(),
                  receiptTime: String(row['回单时间'] || row['receiptTime'] || '').trim(),
                  importDate: new Date().toISOString().split('T')[0],
                  
                  // 所有扩展字段 - 确保包含数据库的所有62个字段
                  dispatchId: String(row['调度ID'] || row['dispatchId'] || '').trim() || null,
                  receiptDate: String(row['回单日期'] || row['receiptDate'] || '').trim() || null,
                  receiptDateDisplay: String(row['回单日期显示'] || row['receiptDateDisplay'] || '').trim() || null,
                  receiptStatus: String(row['回单状态'] || row['receiptStatus'] || '').trim() || null,
                  receiptImageName: String(row['回单图片'] || row['receiptImageName'] || '').trim() || null,
                  receiptImageUrl: String(row['回单图片链接'] || row['receiptImageUrl'] || '').trim() || null,
                  cargoHasDamage: String(row['货损判断'] || row['cargoHasDamage'] || '').trim() === '是' ? true : false,
                  cargoDamageDeductTarget: String(row['货损扣款对象'] || row['cargoDamageDeductTarget'] || '').trim() || null,
                  cargoDamageAmount: parseFloat(String(row['货损金额'] || row['cargoDamageAmount'] || '0')) || null,
                  receiptExpressFee: parseFloat(String(row['回单快递费'] || row['receiptExpressFee'] || '0')) || null,
                  unitPrice: parseFloat(String(row['单价'] || row['unitPrice'] || '0')) || null,
                  calculatedValue: parseFloat(String(row['计算产值'] || row['calculatedValue'] || '0')) || null,
                  groupKey: String(row['分组键'] || row['groupKey'] || '').trim() || null,
                  summaryUnitPrice: parseFloat(String(row['汇总取价(元/吨)'] || row['summaryUnitPrice'] || '0')) || null,
                  singleProductValue: parseFloat(String(row['单单产值(元)'] || row['singleProductValue'] || '0')) || null,
                  // 操作字段为前端UI，不在这里处理
                };

                logs.push(`  ✓ 行${idx + 1}：${transportId} (${routeCode}) - 重量${weight}吨`);
                newWaybills.push(newWaybill);
              } catch (err) {
                logs.push(`  ⚠️ 行${idx + 1}：解析错误 - ${err}`);
              }
            });
          });

          logs.push(`\n=== 导入统计 ===`);
          logs.push(`检测到总行数: ${totalRows}`);
          logs.push(`成功解析: ${newWaybills.length} 条运单数据`);

          // 合并到现有数据
          const processed = [...waybills];
          let added = 0;
          let skipped = 0;
          let overwritten = 0;
          let merged = 0;

          newWaybills.forEach(nw => {
            const existingIndex = processed.findIndex(w => w.transportId === nw.transportId);
            
            if (existingIndex > -1) {
              if (duplicateAction === 'overwrite') {
                // 改进的覆盖逻辑：合并覆盖（新数据有值则覆盖，为空则保留旧值）
                const existing = processed[existingIndex];
                const mergedWaybill: Waybill = {
                  ...existing,
                  // 覆盖所有新导入的有值字段
                  status: nw.status || existing.status,
                  deliveryOrderNo: nw.deliveryOrderNo || existing.deliveryOrderNo,
                  deliveryItemNo: nw.deliveryItemNo || existing.deliveryItemNo,
                  r3DeliveryNo: nw.r3DeliveryNo || existing.r3DeliveryNo,
                  orderNo: nw.orderNo || existing.orderNo,
                  companyName: nw.companyName || existing.companyName,
                  secondaryDispatch: nw.secondaryDispatch || existing.secondaryDispatch,
                  dispatchTime: nw.dispatchTime || existing.dispatchTime,
                  isAssigned: nw.isAssigned || existing.isAssigned,
                  routeCode: nw.routeCode || existing.routeCode,
                  routeDescription: nw.routeDescription || existing.routeDescription,
                  destination: nw.destination || existing.destination,
                  productName: nw.productName || existing.productName,
                  warehouseName: nw.warehouseName || existing.warehouseName,
                  customerDescription: nw.customerDescription || existing.customerDescription,
                  customerPhone: nw.customerPhone || existing.customerPhone,
                  customerAddress: nw.customerAddress || existing.customerAddress,
                  market: nw.market || existing.market,
                  plannedQuantity: nw.plannedQuantity || existing.plannedQuantity,
                  plannedWeight: nw.plannedWeight || existing.plannedWeight,
                  plannedDeliveryTime: nw.plannedDeliveryTime || existing.plannedDeliveryTime,
                  quantity: nw.quantity || existing.quantity,
                  weight: nw.weight || existing.weight,
                  costCreationDate: nw.costCreationDate || existing.costCreationDate,
                  palletMark: nw.palletMark || existing.palletMark,
                  outboundType: nw.outboundType || existing.outboundType,
                  assignedDriverCode: nw.assignedDriverCode || existing.assignedDriverCode,
                  assignedDriverTime: nw.assignedDriverTime || existing.assignedDriverTime,
                  driverCode: nw.driverCode || existing.driverCode,
                  driverName: nw.driverName || existing.driverName,
                  driverPhone: nw.driverPhone || existing.driverPhone,
                  truckNo: nw.truckNo || existing.truckNo,
                  shippingPostDate: nw.shippingPostDate || existing.shippingPostDate,
                  pickupConfirmDate: nw.pickupConfirmDate || existing.pickupConfirmDate,
                  theoreticalDistance: nw.theoreticalDistance || existing.theoreticalDistance,
                  latestArrivalDate: nw.latestArrivalDate || existing.latestArrivalDate,
                  arrivalDate: nw.arrivalDate || existing.arrivalDate,
                  arrivalExceptionReason: nw.arrivalExceptionReason || existing.arrivalExceptionReason,
                  arrivalExceptionNote: nw.arrivalExceptionNote || existing.arrivalExceptionNote,
                  actualArrivalDate: nw.actualArrivalDate || existing.actualArrivalDate,
                  arrivalOffsetDays: nw.arrivalOffsetDays || existing.arrivalOffsetDays,
                  detentionMark: nw.detentionMark || existing.detentionMark,
                  unloadingTime: nw.unloadingTime || existing.unloadingTime,
                  receiptTime: nw.receiptTime || existing.receiptTime,
                  // 保留系统字段
                  id: existing.id,
                  importDate: new Date().toISOString().split('T')[0],
                  
                  // 所有扩展字段的合并更新逻辑
                  dispatchId: nw.dispatchId || existing.dispatchId,
                  receiptDate: nw.receiptDate || existing.receiptDate,
                  receiptDateDisplay: nw.receiptDateDisplay || existing.receiptDateDisplay,
                  receiptStatus: nw.receiptStatus || existing.receiptStatus,
                  receiptImageName: nw.receiptImageName || existing.receiptImageName,
                  receiptImageUrl: nw.receiptImageUrl || existing.receiptImageUrl,
                  cargoHasDamage: nw.cargoHasDamage !== undefined ? nw.cargoHasDamage : existing.cargoHasDamage,
                  cargoDamageDeductTarget: nw.cargoDamageDeductTarget || existing.cargoDamageDeductTarget,
                  cargoDamageAmount: nw.cargoDamageAmount || existing.cargoDamageAmount,
                  receiptExpressFee: nw.receiptExpressFee || existing.receiptExpressFee,
                  unitPrice: nw.unitPrice || existing.unitPrice,
                  calculatedValue: nw.calculatedValue || existing.calculatedValue,
                  groupKey: nw.groupKey || existing.groupKey,
                  summaryUnitPrice: nw.summaryUnitPrice || existing.summaryUnitPrice,
                  singleProductValue: nw.singleProductValue || existing.singleProductValue,
                };
                processed[existingIndex] = mergedWaybill;
                merged++;
                logs.push(`⟳ 合并更新运单: ${nw.transportId}`);
              } else {
                skipped++;
                logs.push(`⊘ 跳过重复运单: ${nw.transportId}`);
              }
            } else {
              processed.push(nw);
              added++;
              logs.push(`✓ 新增运单: ${nw.transportId}`);
            }
          });

          logs.push(`\n=== 导入完成 ===`);
          logs.push(`新增: ${added} 条, 合并更新: ${merged} 条, 跳过: ${skipped} 条`);
          
          // 将数据保存到MySQL数据库
          try {
            // 只发送新导入和需要更新的数据，不包括所有已有数据
            const dataToSave = duplicateAction === 'overwrite' 
              ? processed // 覆盖模式：发送所有处理后的数据
              : newWaybills; // 跳过模式：只发送新数据

            const response = await fetch('http://localhost:3003/api/waybills/import', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                waybills: dataToSave
              })
            });
            
            const result = await response.json();
            
            if (result.success) {
              logs.push(`\n=== 数据库保存成功 ===`);
              logs.push(result.message);
              logs.push(`统计: ${JSON.stringify(result.statistics)}`);
              
              // 重要：保存成功后，从数据库重新获取完整数据
              try {
                const refreshResponse = await fetch('http://localhost:3003/api/waybills');
                const refreshResult = await refreshResponse.json();
                
                if (refreshResult.success && refreshResult.data) {
                  setWaybills(refreshResult.data);
                  logs.push(`\n=== 前端数据刷新完成 ===`);
                  logs.push(`当前数据库总记录数: ${refreshResult.data.length} 条`);
                } else {
                  // 如果刷新失败，至少显示导入的数据
                  setWaybills(processed);
                  logs.push(`\n⚠️ 前端数据刷新失败，显示导入的数据`);
                }
              } catch (refreshError) {
                // 如果刷新失败，至少显示导入的数据
                setWaybills(processed);
                logs.push(`\n⚠️ 前端数据刷新失败: ${String(refreshError)}`);
              }
            } else {
              logs.push(`\n=== 数据库保存失败 ===`);
              logs.push(`错误: ${result.message}`);
              // 保存失败时，不要更新前端状态
            }
          } catch (error) {
            logs.push(`\n=== 数据库保存错误 ===`);
            logs.push(`错误: ${String(error)}`);
            // 保存出错时，不要更新前端状态
          }
          
          setLog(logs);
          setStatus('complete');
        } catch (error) {
          setLog([`❌ 文件解析失败: ${String(error)}`]);
          setStatus('complete');
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      // 发票数据导入（后续实现）
      setLog(['发票数据导入功能开发中...']);
      setStatus('complete');
    }
  };

  const resetForm = () => {
    setStatus('idle');
    setLog([]);
    setUploadedFile(null);
  };

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center">
          <Upload className="mr-2 text-blue-600" /> 基础数据导入
        </h2>
        
        {/* 导出功能按钮 */}
        <div className="flex justify-end mb-4">
          <button 
            onClick={exportToJSON}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>导出运单数据 (JSON)</span>
          </button>
        </div>
        
        <div className="flex space-x-4 mb-6">
          <button 
            onClick={() => setImportType('waybill')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${importType === 'waybill' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}
          >
            运单数据导入
          </button>
          <button 
            onClick={() => setImportType('invoice')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${importType === 'invoice' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}
          >
            发票数据导入
          </button>
        </div>

        {/* Upload Area */}
        <div className="p-6 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50">
          <div className="flex flex-col items-center justify-center space-y-4">
            <FileSpreadsheet size={48} className="text-slate-400" />
            <div className="text-center">
              <p className="text-slate-700 font-medium">点击上传或拖拽文件至此</p>
              <p className="text-xs text-slate-400 mt-1">支持 .xlsx, .xls, .csv 格式</p>
            </div>
            {uploadedFile && (
              <p className="text-sm text-green-600 font-medium">
                已选择: {uploadedFile}
              </p>
            )}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={status === 'analyzing'}
              className="cursor-pointer bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg shadow-sm hover:bg-slate-50 disabled:bg-slate-200 disabled:text-slate-400 transition-colors font-medium"
            >
              {status === 'analyzing' ? '处理中...' : '选择文件'}
            </button>
            <input 
              ref={fileInputRef}
              type="file" 
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="hidden" 
              disabled={status === 'analyzing'}
            />
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div className="flex items-center space-x-2">
            <AlertTriangle size={16} className="text-orange-500" />
            <span className="text-sm font-medium text-slate-700">重复数据处理策略:</span>
          </div>
          <div className="flex space-x-4">
            <label className="flex items-center space-x-2 text-sm text-slate-600 cursor-pointer">
              <input 
                type="radio" 
                name="duplicate" 
                checked={duplicateAction === 'skip'} 
                onChange={() => setDuplicateAction('skip')}
                className="text-blue-600 focus:ring-blue-500"
              />
              <span>跳过 (保留原有数据)</span>
            </label>
            <label className="flex items-center space-x-2 text-sm text-slate-600 cursor-pointer">
              <input 
                type="radio" 
                name="duplicate" 
                checked={duplicateAction === 'overwrite'} 
                onChange={() => setDuplicateAction('overwrite')}
                className="text-blue-600 focus:ring-blue-500"
              />
              <span>覆盖 (使用新数据)</span>
            </label>
          </div>
        </div>
      </div>

      {status !== 'idle' && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-slate-800">导入日志</h3>
            {status === 'complete' && (
              <button
                onClick={resetForm}
                className="text-slate-500 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto bg-slate-50 rounded-lg p-4 font-mono text-xs text-slate-700 border border-slate-200 space-y-1">
            {status === 'analyzing' && <p className="animate-pulse text-blue-600">正在解析文件...</p>}
            {log.map((l, i) => (
              <div key={i} className="text-slate-700 py-0.5">
                {l}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImportData;
