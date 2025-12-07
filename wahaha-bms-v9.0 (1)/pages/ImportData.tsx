
import React, { useState, useContext } from 'react';
import { AppContext } from '../App';
import { Upload, FileSpreadsheet, Check, AlertTriangle } from 'lucide-react';
import { Waybill } from '../types';

const ImportData: React.FC = () => {
  const context = useContext(AppContext);
  const [importType, setImportType] = useState<'waybill' | 'invoice'>('waybill');
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'complete'>('idle');
  const [duplicateAction, setDuplicateAction] = useState<'overwrite' | 'skip'>('skip');
  const [log, setLog] = useState<string[]>([]);

  if (!context) return null;
  const { waybills, setWaybills } = context;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    // Simulate File Parsing
    setStatus('analyzing');
    setLog([]);
    
    setTimeout(() => {
      // Mock Parsed Data from "Excel"
      const newWaybills: Waybill[] = [
        { 
          id: Math.random().toString(), 
          status: '已完成',
          transportId: '10006999', 
          deliveryOrderNo: '110879999', 
          routeCode: 'HZZA12', 
          weight: 30.0, 
          quantity: 2000,
          truckNo: '浙A88888',
          driverName: '李四',
          importDate: new Date().toISOString().split('T')[0] 
        },
        // Duplicate simulation
        { 
          id: Math.random().toString(), 
          status: '已完成',
          transportId: '10006593', 
          deliveryOrderNo: '110873101', 
          routeCode: 'HZZA12', 
          weight: 15.984, 
          quantity: 2160,
          truckNo: '浙A62F10',
          importDate: '2025-05-01' 
        },
      ];

      const logs: string[] = [`解析成功: 发现 ${newWaybills.length} 条记录`];
      
      const processed = [...waybills];
      let added = 0;
      let skipped = 0;
      let overwritten = 0;

      newWaybills.forEach(nw => {
        const existingIndex = processed.findIndex(w => w.transportId === nw.transportId);
        
        if (existingIndex > -1) {
          if (duplicateAction === 'overwrite') {
            processed[existingIndex] = { ...processed[existingIndex], ...nw };
            overwritten++;
            logs.push(`覆盖重复运单: ${nw.transportId}`);
          } else {
            skipped++;
            logs.push(`跳过重复运单: ${nw.transportId}`);
          }
        } else {
          processed.push(nw);
          added++;
          logs.push(`新增运单: ${nw.transportId}`);
        }
      });

      setWaybills(processed);
      setLog(logs);
      setStatus('complete');
    }, 1500);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center">
          <Upload className="mr-2 text-blue-600" /> 数据导入
        </h2>
        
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

        <div className="p-6 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 flex flex-col items-center justify-center space-y-4">
          <FileSpreadsheet size={48} className="text-slate-400" />
          <div className="text-center">
            <p className="text-slate-700 font-medium">点击上传或拖拽文件至此</p>
            <p className="text-xs text-slate-400 mt-1">支持 .xlsx, .csv 格式 (迅尔系统导出模版)</p>
          </div>
          <input 
            type="file" 
            accept=".csv, .xlsx" 
            onChange={handleFileUpload}
            className="hidden" 
            id="file-upload"
          />
          <label 
            htmlFor="file-upload" 
            className="cursor-pointer bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg shadow-sm hover:bg-slate-50"
          >
            选择文件
          </label>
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
          <h3 className="text-lg font-bold text-slate-800 mb-3">导入日志</h3>
          <div className="h-48 overflow-y-auto bg-slate-900 rounded-lg p-4 font-mono text-xs text-green-400">
            {status === 'analyzing' && <p className="animate-pulse">正在校验字段完整性...</p>}
            {log.map((l, i) => (
              <p key={i}>[{new Date().toLocaleTimeString()}] {l}</p>
            ))}
            {status === 'complete' && <p className="text-white mt-2">===== 导入完成 =====</p>}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImportData;
