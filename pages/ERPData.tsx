/**
 * ERP 数据页面
 * - 从车辆调度（DispatchRecord）中提取数据
 * - 计算平均价格 = 总运费 / 总重量
 * - 支持刷新数据并展示表格与汇总
 */
import React, { useContext, useMemo, useState } from 'react';
import { AppContext } from '../App';
import { RefreshCw, ChevronDown } from 'lucide-react';

const ERPData: React.FC = () => {
  const context = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);

  if (!context) return null;
  const { dispatches, setDispatches, waybills } = context;
  const [tick, setTick] = useState(0);

  // 为性能：一次遍历将运单按 dispatchId 聚合为 {weightSum, valueSum, count}
  const dispatchAggregates = useMemo(() => {
    const map = new Map<string, { weightSum: number; valueSum: number; count: number }>();
    for (const w of waybills) {
      const key = w.dispatchId || '';
      if (!key) continue;
      const weight = typeof w.weight === 'number' ? w.weight : Number(w.weight) || 0;
      // 单条产值优先使用 singleProductValue，其次 calculatedValue，再尝试 summaryUnitPrice * weight
      const value = (typeof w.singleProductValue === 'number' && !isNaN(w.singleProductValue))
        ? w.singleProductValue
        : (typeof w.calculatedValue === 'number' && !isNaN(w.calculatedValue))
          ? w.calculatedValue
          : ((w.summaryUnitPrice || 0) * weight);

      const prev = map.get(key);
      if (prev) {
        prev.weightSum += weight;
        prev.valueSum += value;
        prev.count += 1;
      } else {
        map.set(key, { weightSum: weight, valueSum: value, count: 1 });
      }
    }
    return map;
  }, [waybills, tick]);

  // 将 dispatches 映射成表格行，并在行内附带聚合数据
  const records = useMemo(() => {
    return dispatches.map(d => {
      const agg = dispatchAggregates.get(d.id) || { weightSum: 0, valueSum: 0, count: 0 };
      const avgPrice = agg.weightSum > 0 ? parseFloat((agg.valueSum / agg.weightSum).toFixed(2)) : null;
      return {
        id: d.id,
        dispatchNo: d.id,
        dispatchDate: d.dispatchDate,
        truckNo: d.truckNo,
        totalFreight: d.totalFreight || 0,
        totalWeight: d.totalWeight || 0,
        weightSum: agg.weightSum,
        valueSum: agg.valueSum,
        avgPrice,
        linkedCount: agg.count,
      };
    });
  }, [dispatches, dispatchAggregates]);

  // 全量统计（可选）
  const totals = useMemo(() => {
    const totalFreight = records.reduce((s, r) => s + (parseFloat(r.totalFreight) || 0), 0);
    const totalWeight = records.reduce((s, r) => s + (parseFloat(r.totalWeight) || 0), 0);
    // 平均价格不再使用全局总产值/总重量，保留为 null
    return { totalFreight, totalWeight };
  }, [records]);

  // 基于 dispatchAggregates 计算全局产值/重量总和与平均价格（用于页眉展示）
  const globalAgg = useMemo(() => {
    let totalValue = 0;
    let totalWeight = 0;
    for (const [, v] of dispatchAggregates.entries()) {
      totalValue += v.valueSum;
      totalWeight += v.weightSum;
    }
    const avg = totalWeight > 0 ? parseFloat((totalValue / totalWeight).toFixed(2)) : null;
    return { totalValue, totalWeight, avg };
  }, [dispatchAggregates]);

  const handleRefresh = async () => {
    setLoading(true);
    // 模拟短暂延迟；真实应用应重新拉取/同步 dispatches 与 waybills
    await new Promise(resolve => setTimeout(resolve, 200));
    // 触发 recompute
    setTick(t => t + 1);
    setLoading(false);
  };

  // 更新某条调度记录的 TS 单号并写回上层 state
  const handleTSChange = (dispatchId: string, value: string) => {
    if (!setDispatches) return;
    setDispatches(prev => prev.map(d => d.id === dispatchId ? { ...d, tsNumber: value } : d));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">ERP 数据 - 车辆调度提取</h2>
          <p className="text-sm text-slate-500 mt-1">从车辆调度模块提取调度记录并计算平均价格（总运费 ÷ 总重量）</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleRefresh}
            disabled={loading}
            className={`flex items-center space-x-2 bg-white border border-slate-300 px-4 py-2 rounded-lg hover:bg-slate-50 transition-colors ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            <span>{loading ? '刷新中...' : '刷新数据'}</span>
          </button>
          <button
            onClick={() => setExpanded(prev => !prev)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700"
          >
            <ChevronDown size={14} className={`${expanded ? 'rotate-180' : ''} transition-transform`} />
            <span>{expanded ? '收起' : '展开'}</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-4">
            <div className="text-sm text-slate-600">调度记录数: <span className="font-bold text-slate-800">{records.length}</span></div>
            <div className="text-sm text-slate-600">总运费: <span className="font-bold text-slate-800">¥{totals.totalFreight.toFixed(2)}</span></div>
            <div className="text-sm text-slate-600">总重量: <span className="font-bold text-slate-800">{totals.totalWeight.toFixed(3)} 吨</span></div>
          </div>
          <div>
            <span className="text-sm text-slate-500">平均价格: </span>
            {globalAgg.avg !== null ? (
              <span className="ml-2 font-bold text-blue-600">¥{globalAgg.avg.toFixed(2)} / 吨</span>
            ) : (
              <span className="ml-2 font-semibold text-red-600">无有效重量数据，无法计算平均价格</span>
            )}
          </div>
        </div>

        {expanded && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                <tr>
                  <th className="p-3">序号</th>
                  <th className="p-3">调度单号</th>
                  <th className="p-3">调度日期</th>
                  <th className="p-3">车牌号</th>
                  <th className="p-3 text-right">运费 (元)</th>
                  <th className="p-3 text-right">重量 (吨)</th>
                  <th className="p-3 text-right">发货重量总和 (吨)</th>
                  <th className="p-3 text-right">单单产值总和 (元)</th>
                  <th className="p-3 text-right">平均价格 (元/吨)</th>
                  <th className="p-3 text-right">TS单号</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r, idx) => (
                  <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-3">{idx + 1}</td>
                    <td className="p-3 font-mono">{r.dispatchNo}</td>
                    <td className="p-3 whitespace-nowrap">{r.dispatchDate}</td>
                    <td className="p-3">{r.truckNo}</td>
                    <td className="p-3 text-right">¥{(r.totalFreight || 0).toFixed(2)}</td>
                    <td className="p-3 text-right">{(r.totalWeight || 0).toFixed(3)}</td>
                    <td className="p-3 text-right">{(r.weightSum || 0).toFixed(3)}</td>
                    <td className="p-3 text-right">¥{(r.valueSum || 0).toFixed(2)}</td>
                    <td className="p-3 text-right">
                      {r.avgPrice !== null ? (
                        <span>¥{r.avgPrice.toFixed(2)}</span>
                      ) : (
                        <span className="text-red-600">无有效重量数据</span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <input
                        type="text"
                        value={(dispatches.find(d => d.id === r.id)?.tsNumber) || ''}
                        onChange={(e) => handleTSChange(r.id, e.target.value)}
                        placeholder="输入 TS 单号"
                        className="w-40 px-2 py-1 border rounded text-sm"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-bold">
                <tr>
                  <td colSpan={6} className="p-3 text-right">合计/平均</td>
                  <td className="p-3 text-right">¥{totals.totalFreight.toFixed(2)}</td>
                  <td className="p-3 text-right">{totals.totalWeight.toFixed(3)} 吨</td>
                  <td className="p-3 text-right">¥{globalAgg.totalValue.toFixed(2)}</td>
                  <td className="p-3 text-right">
                    {globalAgg.avg !== null ? (
                      <span>¥{globalAgg.avg.toFixed(2)} / 吨</span>
                    ) : (
                      <span className="text-red-600">无有效重量数据，无法计算平均价格</span>
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

      </div>
    </div>
  );
};

export default ERPData;
