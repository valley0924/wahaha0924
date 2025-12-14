import React, { useContext, useState, useMemo } from 'react';
import { AppContext } from '../App';
import { Waybill, DispatchRecord } from '../types';
import { 
  DollarSign, Truck, AlertCircle, ChevronDown, ChevronUp, Download, 
  CheckSquare, Square, Search, Calendar, FileText, CheckCircle 
} from 'lucide-react';
import * as XLSX from 'xlsx';

/**
 * 支付结算管理模块 - 增强版
 * 
 * 新功能：
 * 1. 多司机搜索和勾选
 * 2. 日期范围筛选
 * 3. 支付计划生成
 * 4. 多维度汇总
 * 5. Excel 导出
 */

interface PaymentDetail {
  waybillId: string;
  transportId: string;
  driverName: string;
  cargoHasDamage: boolean;
  cargoDamageAmount: number;
  cargoDamageDeductTarget: string;
  receiptExpressFee: number;
  totalDeduction: number;
}

interface DispatchPaymentSummary {
  dispatchId: string;
  dispatchDate: string;
  truckNo: string;
  driverName: string;
  totalFreight: number;
  totalWeight: number;
  receiptForm: string;
  cargoDamageTotal: number;
  cargoDamageDeductTargets: Map<string, number>;
  receiptExpressFeeTotal: number;
  actualPayment: number;
  paymentMethods: {
    huodaiAmount: number;
    cashAmount: number;
    oilcardAmount: number;
    otherAmount: number;
  };
  paymentDetails: PaymentDetail[];
  isSelected?: boolean;
}

interface PaymentPlan {
  id: string;
  createdAt: string;
  dispatchIds: string[];
  driverNames: string[];
  totalAmount: number;
  paymentBreakdown: {
    huodai: number;
    cash: number;
    oilcard: number;
    other: number;
  };
  itemCount: number;
  status: 'pending' | 'approved' | 'paid';
}

const PaymentSettlement: React.FC = () => {
  const context = useContext(AppContext);
  const [expandedDispatchId, setExpandedDispatchId] = useState<string | null>(null);
  
  // 筛选状态
  const [driverSearchInput, setDriverSearchInput] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  
  // 勾选状态
  const [selectedDispatchIds, setSelectedDispatchIds] = useState<Set<string>>(new Set());
  
  // 支付计划
  const [paymentPlans, setPaymentPlans] = useState<PaymentPlan[]>([]);
  const [showPaymentPlanModal, setShowPaymentPlanModal] = useState(false);
  const [selectedPlans, setSelectedPlans] = useState<Set<string>>(new Set());

  if (!context) return null;
  const { waybills, dispatches } = context;

  /**
   * 计算单个调度的支付明细（保持原有逻辑）
   */
  const calculateDispatchPaymentSummary = (dispatch: DispatchRecord): DispatchPaymentSummary => {
    const relatedWaybills = waybills.filter(w => w.dispatchId === dispatch.id);

    const summary: DispatchPaymentSummary = {
      dispatchId: dispatch.id,
      dispatchDate: dispatch.dispatchDate,
      truckNo: dispatch.truckNo,
      driverName: dispatch.driverName,
      totalFreight: dispatch.totalFreight || 0,
      totalWeight: dispatch.totalWeight || 0,
      receiptForm: dispatch.receiptForm || '-',
      cargoDamageTotal: 0,
      cargoDamageDeductTargets: new Map(),
      receiptExpressFeeTotal: 0,
      actualPayment: 0,
      paymentMethods: {
        huodaiAmount: dispatch.huodaiAmount || 0,
        cashAmount: dispatch.cashAmount || 0,
        oilcardAmount: dispatch.oilcardAmount || 0,
        otherAmount: dispatch.otherAmount || 0,
      },
      paymentDetails: [],
      isSelected: selectedDispatchIds.has(dispatch.id),
    };

    relatedWaybills.forEach(waybill => {
      const cargoDamageAmount = waybill.cargoHasDamage ? (waybill.cargoDamageAmount || 0) : 0;
      const receiptExpressFee = waybill.receiptExpressFee || 0;
      const totalDeduction = cargoDamageAmount + receiptExpressFee;

      summary.cargoDamageTotal += cargoDamageAmount;

      if (waybill.cargoHasDamage && cargoDamageAmount > 0) {
        const target = waybill.cargoDamageDeductTarget || '司机运费扣除';
        const existing = summary.cargoDamageDeductTargets.get(target) || 0;
        summary.cargoDamageDeductTargets.set(target, existing + cargoDamageAmount);
      }

      summary.receiptExpressFeeTotal += receiptExpressFee;

      summary.paymentDetails.push({
        waybillId: waybill.id,
        transportId: waybill.transportId,
        driverName: waybill.driverName || '-',
        cargoHasDamage: waybill.cargoHasDamage || false,
        cargoDamageAmount,
        cargoDamageDeductTarget: waybill.cargoDamageDeductTarget || '-',
        receiptExpressFee,
        totalDeduction,
      });
    });

    summary.actualPayment = summary.totalFreight - summary.cargoDamageTotal - summary.receiptExpressFeeTotal;
    return summary;
  };

  /**
   * 多司机搜索逻辑
   */
  const parseDriverNames = (input: string): string[] => {
    return input
      .split(/\s+/)
      .map(d => d.trim())
      .filter(d => d.length > 0);
  };

  /**
   * 应用筛选的调度记录
   */
  const filteredSummaries = useMemo(() => {
    let results = dispatches.map(d => calculateDispatchPaymentSummary(d));

    // 日期范围筛选
    if (dateStart) {
      results = results.filter(s => s.dispatchDate >= dateStart);
    }
    if (dateEnd) {
      results = results.filter(s => s.dispatchDate <= dateEnd);
    }

    // 司机搜索筛选
    if (driverSearchInput.trim()) {
      const driverNames = parseDriverNames(driverSearchInput);
      results = results.filter(s =>
        driverNames.some(name => s.driverName.includes(name))
      );
    }

    return results;
  }, [dispatches, waybills, driverSearchInput, dateStart, dateEnd, selectedDispatchIds]);

  /**
   * 计算总体统计
   */
  const totalStats = useMemo(() => {
    const total = {
      totalFreight: 0,
      totalCargoDamage: 0,
      totalExpressFee: 0,
      totalActualPayment: 0,
      selectedCount: 0,
    };

    filteredSummaries.forEach(s => {
      total.totalFreight += s.totalFreight;
      total.totalCargoDamage += s.cargoDamageTotal;
      total.totalExpressFee += s.receiptExpressFeeTotal;
      total.totalActualPayment += s.actualPayment;
      if (selectedDispatchIds.has(s.dispatchId)) {
        total.selectedCount++;
      }
    });

    return total;
  }, [filteredSummaries, selectedDispatchIds]);

  /**
   * 计算勾选项的汇总
   */
  const selectedStats = useMemo(() => {
    const selectedSummaries = filteredSummaries.filter(s => selectedDispatchIds.has(s.dispatchId));
    
    const breakdown = {
      huodai: 0,
      cash: 0,
      oilcard: 0,
      other: 0,
      total: 0,
      itemCount: selectedSummaries.length,
      drivers: new Set<string>(),
    };

    selectedSummaries.forEach(s => {
      breakdown.huodai += s.paymentMethods.huodaiAmount;
      breakdown.cash += s.paymentMethods.cashAmount;
      breakdown.oilcard += s.paymentMethods.oilcardAmount;
      breakdown.other += s.paymentMethods.otherAmount;
      breakdown.drivers.add(s.driverName);
    });

    breakdown.total = breakdown.huodai + breakdown.cash + breakdown.oilcard + breakdown.other;
    return breakdown;
  }, [filteredSummaries, selectedDispatchIds]);

  /**
   * 勾选操作
   */
  const toggleDispatchSelection = (dispatchId: string) => {
    const newSelected = new Set(selectedDispatchIds);
    if (newSelected.has(dispatchId)) {
      newSelected.delete(dispatchId);
    } else {
      newSelected.add(dispatchId);
    }
    setSelectedDispatchIds(newSelected);
  };

  /**
   * 全选/反选
   */
  const toggleSelectAll = () => {
    if (selectedDispatchIds.size === filteredSummaries.length) {
      setSelectedDispatchIds(new Set());
    } else {
      const allIds = new Set(filteredSummaries.map(s => s.dispatchId));
      setSelectedDispatchIds(allIds);
    }
  };

  /**
   * 获取特定调度的回单状态
   * @param dispatchId 调度ID
   * @returns { hasAllReceipts: boolean, missingCount: number, missingWaybillIds: string[] }
   */
  const getDispatchReceiptStatus = (dispatchId: string) => {
    const relatedWaybills = waybills.filter(w => w.dispatchId === dispatchId);
    const missingWaybills = relatedWaybills.filter(w => 
      !w.receiptDate || !w.receiptImageUrl || w.receiptStatus !== '已提交'
    );

    return {
      hasAllReceipts: missingWaybills.length === 0,
      missingCount: missingWaybills.length,
      missingWaybillIds: missingWaybills.map(w => w.transportId),
      totalWaybills: relatedWaybills.length,
    };
  };

  /**
   * 验证回单状态
   * @returns { valid: boolean, missingReceipts: Array<{ dispatchId, driverName, missingCount }> }
   */
  const checkReceiptStatus = () => {
    const selectedSummaries = filteredSummaries.filter(s => selectedDispatchIds.has(s.dispatchId));
    const missingReceipts: Array<{ dispatchId: string; driverName: string; missingCount: number; waybillIds: string[] }> = [];

    selectedSummaries.forEach(summary => {
      // 获取该调度的所有关联运单
      const relatedWaybills = waybills.filter(w => w.dispatchId === summary.dispatchId);
      
      // 检查未提交回单的运单
      const missingWaybills = relatedWaybills.filter(w => 
        !w.receiptDate || !w.receiptImageUrl || w.receiptStatus !== '已提交'
      );

      if (missingWaybills.length > 0) {
        missingReceipts.push({
          dispatchId: summary.dispatchId,
          driverName: summary.driverName,
          missingCount: missingWaybills.length,
          waybillIds: missingWaybills.map(w => w.transportId),
        });
      }
    });

    return {
      valid: missingReceipts.length === 0,
      missingReceipts,
    };
  };

  /**
   * 生成支付计划
   */
  const generatePaymentPlan = () => {
    if (selectedDispatchIds.size === 0) {
      alert('请先勾选至少一条单据');
      return;
    }

    // ========== 新增：验证回单状态 ==========
    const receiptCheck = checkReceiptStatus();
    
    if (!receiptCheck.valid) {
      const missingDetails = receiptCheck.missingReceipts
        .map(item => `${item.dispatchId} (${item.driverName}): ${item.waybillIds.join(', ')} 共${item.missingCount}张缺回单`)
        .join('\n');
      
      alert(
        `❌ 以下调度记录存在未提交回单的运单，暂无法进行支付：\n\n${missingDetails}\n\n请先在【运单管理】模块补齐回单后再进行支付。`
      );
      return;
    }
    // ========== 验证完成 ==========

    const selectedSummaries = filteredSummaries.filter(s => selectedDispatchIds.has(s.dispatchId));
    
    const newPlan: PaymentPlan = {
      id: `PP${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
      dispatchIds: Array.from(selectedDispatchIds),
      driverNames: Array.from(selectedStats.drivers),
      totalAmount: selectedStats.total,
      paymentBreakdown: {
        huodai: selectedStats.huodai,
        cash: selectedStats.cash,
        oilcard: selectedStats.oilcard,
        other: selectedStats.other,
      },
      itemCount: selectedStats.itemCount,
      status: 'pending',
    };

    setPaymentPlans([...paymentPlans, newPlan]);
    setSelectedDispatchIds(new Set());
    alert(`✅ 支付计划 ${newPlan.id} 已生成！\n共 ${newPlan.itemCount} 笔单据，总额 ¥${newPlan.totalAmount.toFixed(2)}\n\n所有相关运单回单已齐全，可进行支付流程。`);
  };

  /**
   * 导出为Excel
   */
  const exportToExcel = () => {
    if (selectedDispatchIds.size === 0) {
      alert('请先勾选至少一条单据');
      return;
    }

    // ========== 新增：验证回单状态 ==========
    const receiptCheck = checkReceiptStatus();
    
    if (!receiptCheck.valid) {
      const missingDetails = receiptCheck.missingReceipts
        .map(item => `${item.dispatchId} (${item.driverName}): ${item.waybillIds.join(', ')} 共${item.missingCount}张缺回单`)
        .join('\n');
      
      alert(
        `❌ 以下调度记录存在未提交回单的运单，暂无法导出支付：\n\n${missingDetails}\n\n请先在【运单管理】模块补齐回单后再进行导出。`
      );
      return;
    }
    // ========== 验证完成 ==========

    const selectedSummaries = filteredSummaries.filter(s => selectedDispatchIds.has(s.dispatchId));
    
    // 构建数据
    const exportData: any[] = [];

    // 添加汇总信息
    exportData.push({
      '类别': '汇总信息',
      '项目': '支付方式分类汇总',
      '金额': '',
    });
    exportData.push({
      '类别': '支付方式',
      '项目': '货代平台',
      '金额': selectedStats.huodai.toFixed(2),
    });
    exportData.push({
      '类别': '支付方式',
      '项目': '现金',
      '金额': selectedStats.cash.toFixed(2),
    });
    exportData.push({
      '类别': '支付方式',
      '项目': '油卡',
      '金额': selectedStats.oilcard.toFixed(2),
    });
    exportData.push({
      '类别': '支付方式',
      '项目': '其他',
      '金额': selectedStats.other.toFixed(2),
    });
    exportData.push({
      '类别': '合计',
      '项目': '总金额',
      '金额': selectedStats.total.toFixed(2),
    });

    exportData.push({ '类别': '', '项目': '', '金额': '' }); // 空行

    // 添加单据明细
    exportData.push({
      '类别': '单据明细',
      '项目': '调度管理信息',
      '金额': '',
    });

    selectedSummaries.forEach(summary => {
      exportData.push({
        '类别': '调度信息',
        '项目': `${summary.dispatchId}`,
        '司机': summary.driverName,
        '车牌': summary.truckNo,
        '总运费': summary.totalFreight.toFixed(2),
        '货损': summary.cargoDamageTotal.toFixed(2),
        '快递费': summary.receiptExpressFeeTotal.toFixed(2),
        '应付': summary.actualPayment.toFixed(2),
        '货代平台': summary.paymentMethods.huodaiAmount.toFixed(2),
        '现金': summary.paymentMethods.cashAmount.toFixed(2),
        '油卡': summary.paymentMethods.oilcardAmount.toFixed(2),
        '其他': summary.paymentMethods.otherAmount.toFixed(2),
      });

      // 运单明细
      summary.paymentDetails.forEach(detail => {
        exportData.push({
          '类别': '运单明细',
          '项目': detail.transportId,
          '有无货损': detail.cargoHasDamage ? '有' : '无',
          '货损金额': detail.cargoDamageAmount.toFixed(2),
          '快递费': detail.receiptExpressFee.toFixed(2),
          '合计扣款': detail.totalDeduction.toFixed(2),
        });
      });

      exportData.push({ '类别': '', '项目': '', '金额': '' }); // 空行
    });

    // 创建工作簿
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '支付计划');

    // 设置列宽
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 20 },
      { wch: 15 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
    ];

    // 导出文件
    const fileName = `支付计划_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, fileName);
    alert('✅ Excel 文件已导出！所有回单均已提交，数据真实有效。');
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center mb-2">
          <DollarSign size={28} className="mr-3 text-emerald-600" />
          支付结算管理
        </h2>
        <p className="text-sm text-slate-600">
          支持多维度筛选、支付计划生成、Excel导出，全流程支付审批管理
        </p>
      </div>

      {/* 筛选条件区 */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-4">
        <h3 className="text-sm font-bold text-slate-800">筛选条件</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 司机搜索 */}
          <div>
            <label className="block text-sm text-slate-600 mb-2">司机搜索（空格分隔）</label>
            <div className="relative">
              <Search size={18} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="如: 张三 李四"
                value={driverSearchInput}
                onChange={(e) => setDriverSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            {driverSearchInput && (
              <p className="text-xs text-slate-500 mt-1">
                搜索条件: {parseDriverNames(driverSearchInput).join(', ')}
              </p>
            )}
          </div>

          {/* 起始日期 */}
          <div>
            <label className="block text-sm text-slate-600 mb-2">起始日期</label>
            <div className="relative">
              <Calendar size={18} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="date"
                value={dateStart}
                onChange={(e) => setDateStart(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          {/* 结束日期 */}
          <div>
            <label className="block text-sm text-slate-600 mb-2">结束日期</label>
            <div className="relative">
              <Calendar size={18} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="date"
                value={dateEnd}
                onChange={(e) => setDateEnd(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 统计信息和操作按钮 */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center space-x-6">
            <div>
              <p className="text-xs text-slate-500">筛选结果</p>
              <p className="text-2xl font-bold text-slate-800">{filteredSummaries.length}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">已勾选</p>
              <p className="text-2xl font-bold text-blue-600">{selectedDispatchIds.size}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">勾选金额</p>
              <p className="text-2xl font-bold text-green-600">¥{selectedStats.total.toFixed(2)}</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={toggleSelectAll}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors flex items-center space-x-2"
            >
              {selectedDispatchIds.size === filteredSummaries.length && filteredSummaries.length > 0 ? (
                <CheckSquare size={18} className="text-blue-600" />
              ) : (
                <Square size={18} className="text-slate-400" />
              )}
              <span>{selectedDispatchIds.size === filteredSummaries.length ? '取消全选' : '全选'}</span>
            </button>
            
            <button
              onClick={generatePaymentPlan}
              disabled={selectedDispatchIds.size === 0}
              className={`px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 ${
                selectedDispatchIds.size > 0
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <FileText size={18} />
              <span>生成支付计划</span>
            </button>

            <button
              onClick={exportToExcel}
              disabled={selectedDispatchIds.size === 0}
              className={`px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 ${
                selectedDispatchIds.size > 0
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Download size={18} />
              <span>导出 Excel</span>
            </button>
          </div>
        </div>

        {/* 勾选项的支付方式分类显示 */}
        {selectedDispatchIds.size > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-xs text-slate-500">货代平台</p>
              <p className="text-lg font-bold text-blue-600">¥{selectedStats.huodai.toFixed(2)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-500">现金</p>
              <p className="text-lg font-bold text-green-600">¥{selectedStats.cash.toFixed(2)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-500">油卡</p>
              <p className="text-lg font-bold text-orange-600">¥{selectedStats.oilcard.toFixed(2)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-500">其他</p>
              <p className="text-lg font-bold text-purple-600">¥{selectedStats.other.toFixed(2)}</p>
            </div>
          </div>
        )}
      </div>

      {/* 单据列表 */}
      {filteredSummaries.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center text-slate-400">
          <AlertCircle size={32} className="mx-auto mb-3 opacity-40" />
          <p>暂无符合条件的单据</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredSummaries.map(summary => (
            <div key={summary.dispatchId} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              {/* 摘要行 */}
              <div className="flex items-center p-4 hover:bg-slate-50 transition-colors border-b border-slate-100">
                <div className="mr-4">
                  <button
                    onClick={() => toggleDispatchSelection(summary.dispatchId)}
                    className="p-1 hover:bg-slate-200 rounded transition-colors"
                  >
                    {selectedDispatchIds.has(summary.dispatchId) ? (
                      <CheckSquare size={20} className="text-blue-600" />
                    ) : (
                      <Square size={20} className="text-slate-400" />
                    )}
                  </button>
                </div>

                <div className="flex-1 grid grid-cols-6 gap-4 items-center">
                  <div className="flex items-center space-x-3">
                    <Truck size={18} className="text-blue-600 flex-shrink-0" />
                    <div>
                      <p className="font-mono text-sm text-blue-600">{summary.dispatchId}</p>
                      <p className="text-xs text-slate-500">{summary.dispatchDate}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-slate-700">{summary.driverName}</p>
                    <p className="text-xs text-slate-500">{summary.truckNo}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-500">总运费</p>
                    <p className="text-sm font-bold text-amber-600">¥{summary.totalFreight.toFixed(2)}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-500">扣款</p>
                    <p className="text-sm font-bold text-red-600">
                      ¥{(summary.cargoDamageTotal + summary.receiptExpressFeeTotal).toFixed(2)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-500">应付</p>
                    <p className="text-sm font-bold text-green-600">¥{summary.actualPayment.toFixed(2)}</p>
                  </div>

                  {/* 回单状态指示器 */}
                  <div className="flex flex-col items-center justify-center">
                    {(() => {
                      const receiptStatus = getDispatchReceiptStatus(summary.dispatchId);
                      if (receiptStatus.hasAllReceipts) {
                        return (
                          <div className="text-center">
                            <CheckCircle size={24} className="text-green-600 mx-auto mb-1" />
                            <p className="text-xs text-green-600 font-semibold">回单齐全</p>
                          </div>
                        );
                      } else {
                        return (
                          <div className="text-center cursor-help" title={`缺少 ${receiptStatus.missingCount} 张回单: ${receiptStatus.missingWaybillIds.join(', ')}`}>
                            <AlertCircle size={24} className="text-red-600 mx-auto mb-1" />
                            <p className="text-xs text-red-600 font-semibold">缺 {receiptStatus.missingCount} 张</p>
                          </div>
                        );
                      }
                    })()}
                  </div>

                  <button
                    onClick={() =>
                      setExpandedDispatchId(
                        expandedDispatchId === summary.dispatchId ? null : summary.dispatchId
                      )
                    }
                    className="text-slate-400 hover:text-slate-600 ml-auto"
                  >
                    {expandedDispatchId === summary.dispatchId ? (
                      <ChevronUp size={20} />
                    ) : (
                      <ChevronDown size={20} />
                    )}
                  </button>
                </div>
              </div>

              {/* 展开的详细信息 */}
              {expandedDispatchId === summary.dispatchId && (
                <div className="p-4 bg-slate-50 space-y-4 border-t border-slate-100">
                  {/* 回单缺失提示 */}
                  {(() => {
                    const receiptStatus = getDispatchReceiptStatus(summary.dispatchId);
                    if (!receiptStatus.hasAllReceipts) {
                      return (
                        <div className="bg-red-50 border border-red-300 rounded-lg p-4 flex items-start space-x-3">
                          <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-semibold text-red-800">⚠️ 回单不齐全</p>
                            <p className="text-xs text-red-700 mt-1">
                              共 {receiptStatus.totalWaybills} 张运单，缺少 {receiptStatus.missingCount} 张回单：
                              <span className="font-mono block mt-1">{receiptStatus.missingWaybillIds.join(', ')}</span>
                            </p>
                            <p className="text-xs text-red-700 mt-2">
                              ⚠️ 生成支付计划和导出前，请先在<span className="font-semibold">【运单管理】</span>模块补齐回单！
                            </p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* 支付方式分布 */}
                  <div className="bg-white rounded-lg p-4 border border-slate-200">
                    <h4 className="text-sm font-bold text-slate-800 mb-3">支付方式分配</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-xs text-slate-500">货代平台</p>
                        <p className="text-lg font-bold text-blue-600">
                          ¥{summary.paymentMethods.huodaiAmount.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">现金</p>
                        <p className="text-lg font-bold text-green-600">
                          ¥{summary.paymentMethods.cashAmount.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">油卡</p>
                        <p className="text-lg font-bold text-orange-600">
                          ¥{summary.paymentMethods.oilcardAmount.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">其他</p>
                        <p className="text-lg font-bold text-purple-600">
                          ¥{summary.paymentMethods.otherAmount.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 货损扣款 */}
                  {summary.cargoDamageTotal > 0 && (
                    <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                      <h4 className="text-sm font-bold text-red-800 mb-2">货损扣款明细</h4>
                      <p className="text-sm text-red-700 mb-2">
                        <span className="font-medium">总货损金额：</span>
                        <span className="font-bold">¥{summary.cargoDamageTotal.toFixed(2)}</span>
                      </p>
                      <div className="space-y-1">
                        {Array.from(summary.cargoDamageDeductTargets.entries()).map(([target, amount]) => (
                          <p key={target} className="text-sm text-red-700">
                            <span className="font-medium">{target}：</span>
                            <span className="font-bold">¥{amount.toFixed(2)}</span>
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 代扣快递费 */}
                  {summary.receiptExpressFeeTotal > 0 && (
                    <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                      <h4 className="text-sm font-bold text-orange-800 mb-2">代扣快递费</h4>
                      <p className="text-sm text-orange-700">
                        <span className="font-medium">代扣快递费总额：</span>
                        <span className="font-bold">¥{summary.receiptExpressFeeTotal.toFixed(2)}</span>
                      </p>
                    </div>
                  )}

                  {/* 运单明细表 */}
                  <div className="bg-white rounded-lg p-4 border border-slate-200">
                    <h4 className="text-sm font-bold text-slate-800 mb-3">关联运单明细</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-100">
                          <tr>
                            <th className="p-2 text-left text-slate-600">运输单号</th>
                            <th className="p-2 text-center text-slate-600">有无货损</th>
                            <th className="p-2 text-right text-slate-600">货损金额</th>
                            <th className="p-2 text-center text-slate-600">扣款对象</th>
                            <th className="p-2 text-right text-slate-600">快递费</th>
                            <th className="p-2 text-right text-slate-600">合计扣款</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {summary.paymentDetails.map(detail => (
                            <tr key={detail.waybillId} className="hover:bg-slate-50">
                              <td className="p-2 font-mono text-blue-600">{detail.transportId}</td>
                              <td className="p-2 text-center">
                                {detail.cargoHasDamage ? (
                                  <span className="inline-block px-2 py-1 bg-red-100 text-red-700 text-xs rounded">有</span>
                                ) : (
                                  <span className="inline-block px-2 py-1 bg-green-100 text-green-700 text-xs rounded">无</span>
                                )}
                              </td>
                              <td className="p-2 text-right font-bold text-red-600">
                                ¥{detail.cargoDamageAmount.toFixed(2)}
                              </td>
                              <td className="p-2 text-center text-slate-700 text-xs">{detail.cargoDamageDeductTarget}</td>
                              <td className="p-2 text-right font-bold text-orange-600">
                                ¥{detail.receiptExpressFee.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-bold text-slate-700">
                                ¥{detail.totalDeduction.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 支付计划历史 */}
      {paymentPlans.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <h3 className="text-lg font-bold text-slate-800 mb-4">支付计划历史</h3>
          <div className="space-y-3">
            {paymentPlans.map(plan => (
              <div key={plan.id} className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <FileText size={20} className="text-blue-600" />
                    <div>
                      <p className="font-mono text-sm text-blue-600 font-bold">{plan.id}</p>
                      <p className="text-xs text-slate-500">{plan.createdAt}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-xs text-slate-500">包含单据</p>
                      <p className="text-lg font-bold text-slate-800">{plan.itemCount}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">涉及司机</p>
                      <p className="text-sm font-bold text-slate-800">{plan.driverNames.join(', ')}</p>
                    </div>
                    <div className="text-right pr-4">
                      <p className="text-xs text-slate-500">总金额</p>
                      <p className="text-lg font-bold text-green-600">¥{plan.totalAmount.toFixed(2)}</p>
                    </div>
                    <div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        plan.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                        plan.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {plan.status === 'pending' ? '待审批' : plan.status === 'approved' ? '已审批' : '已支付'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4 text-center text-sm">
                  <div>
                    <p className="text-slate-500">货代平台</p>
                    <p className="font-bold text-blue-600">¥{plan.paymentBreakdown.huodai.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">现金</p>
                    <p className="font-bold text-green-600">¥{plan.paymentBreakdown.cash.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">油卡</p>
                    <p className="font-bold text-orange-600">¥{plan.paymentBreakdown.oilcard.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">其他</p>
                    <p className="font-bold text-purple-600">¥{plan.paymentBreakdown.other.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentSettlement;
