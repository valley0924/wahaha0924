/**
 * 产值计算模块 (V10.0)
 * 
 * 功能：
 * 1. 按"指派司机时间的日期 + 线路代码 + R3送货单单号"分组
 * 2. 汇总取价和单单产值计算
 * 3. 分组统计和校验
 * 4. 支持手动触发重新计算
 */

import React, { useState, useContext, useMemo } from 'react';
import { AppContext } from '../App';
import {
  calculateWaybillValues,
  getGroupStatistics,
  validateCalculations,
  GroupStatistics,
  ValidationResult,
} from '../services/valueCalculationService';
import {
  Calculator, RefreshCw, AlertTriangle, CheckCircle, TrendingUp, BarChart3
} from 'lucide-react';

const ValueCalculation: React.FC = () => {
  const context = useContext(AppContext);
  const [isCalculating, setIsCalculating] = useState(false);
  const [showStats, setShowStats] = useState(false);

  if (!context) return null;
  const { waybills, setWaybills, contracts } = context;

  /**
   * 执行产值计算
   */
  const handleRecalculate = async () => {
    setIsCalculating(true);
    try {
      // 调用计算服务
      const calculatedWaybills = calculateWaybillValues(waybills, contracts);
      setWaybills(calculatedWaybills);
      
      // 短暂延迟以显示加载动画
      await new Promise(resolve => setTimeout(resolve, 300));
    } finally {
      setIsCalculating(false);
    }
  };

  /**
   * 获取分组统计信息
   */
  const groupStats = useMemo<GroupStatistics[]>(() => {
    return getGroupStatistics(waybills, contracts);
  }, [waybills, contracts]);

  /**
   * 获取校验结果
   */
  const validationResult = useMemo<ValidationResult>(() => {
    return validateCalculations(waybills);
  }, [waybills]);

  /**
   * 计算汇总统计
   */
  const summary = useMemo(() => {
    const totalWaybills = waybills.length;
    const pricedWaybills = waybills.filter(w => w.summaryUnitPrice !== undefined).length;
    const totalValue = waybills.reduce((sum, w) => sum + (parseFloat(w.singleProductValue) || 0), 0);
    const avgValue = totalWaybills > 0 ? totalValue / totalWaybills : 0;

    return { totalWaybills, pricedWaybills, totalValue, avgValue };
  }, [waybills]);

  return (
    <div className="space-y-6">
      {/* 标题和操作栏 */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-800 flex items-center">
            <Calculator className="mr-2 text-blue-600" />
            产值计算模块
          </h2>
          <button
            onClick={handleRecalculate}
            disabled={isCalculating || contracts.length === 0}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
          >
            <RefreshCw size={18} className={isCalculating ? 'animate-spin' : ''} />
            <span>{isCalculating ? '计算中...' : '重新计算产值'}</span>
          </button>
        </div>
        <p className="text-sm text-slate-600">
          按"指派司机时间的日期 + 线路代码 + R3送货单单号"三个维度分组，计算汇总取价和单单产值
        </p>
      </div>

      {/* 校验提示 */}
      {!validationResult.isValid && (
        <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 flex items-start space-x-3">
          <AlertTriangle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <p className="text-sm font-semibold text-yellow-800">
              ⚠️ 存在未配置价格的线路
            </p>
            {validationResult.messages.map((msg, i) => (
              <p key={i} className="text-sm text-yellow-700 mt-1">{msg}</p>
            ))}
          </div>
        </div>
      )}

      {/* 汇总统计卡片 */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <p className="text-xs text-slate-500 mb-1">总运单数</p>
          <p className="text-2xl font-bold text-slate-800">{summary.totalWaybills}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <p className="text-xs text-slate-500 mb-1">已取价</p>
          <p className="text-2xl font-bold text-green-600">
            {summary.pricedWaybills}
            <span className="text-sm text-slate-400 ml-1">
              ({((summary.pricedWaybills / summary.totalWaybills) * 100).toFixed(0)}%)
            </span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <p className="text-xs text-slate-500 mb-1">总产值</p>
          <p className="text-2xl font-bold text-blue-600">
            ¥{summary.totalValue.toFixed(2)}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <p className="text-xs text-slate-500 mb-1">平均产值/单</p>
          <p className="text-2xl font-bold text-purple-600">
            ¥{summary.avgValue.toFixed(2)}
          </p>
        </div>
      </div>

      {/* 分组统计表 */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center p-4 border-b border-slate-100 bg-slate-50">
          <BarChart3 size={20} className="text-blue-600 mr-2" />
          <h3 className="font-bold text-slate-800">分组统计（按日期+路线+R3单号）</h3>
          <button
            onClick={() => setShowStats(!showStats)}
            className="ml-auto text-sm text-blue-600 hover:text-blue-700"
          >
            {showStats ? '隐藏' : '展开'}统计
          </button>
        </div>

        {showStats && groupStats.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">分组键</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-700">运单数</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-700">总重量(吨)</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-700">汇总取价(元/吨)</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">组合产值</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-700">状态</th>
                </tr>
              </thead>
              <tbody>
                {groupStats.map((stat, idx) => (
                  <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-700 font-mono text-xs">{stat.groupKey}</td>
                    <td className="px-4 py-3 text-center text-slate-700">{stat.count}</td>
                    <td className="px-4 py-3 text-center text-slate-700">{stat.totalWeight.toFixed(2)}</td>
                    <td className="px-4 py-3 text-center">
                      {stat.summaryUnitPrice !== null ? (
                        <span className="font-bold text-green-600">¥{stat.summaryUnitPrice.toFixed(2)}</span>
                      ) : (
                        <span className="text-red-600">无匹配价格</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {stat.totalValue !== null ? (
                        <span className="font-bold text-blue-600">¥{stat.totalValue.toFixed(2)}</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {stat.hasMatchedContract ? (
                        <CheckCircle size={16} className="text-green-600 mx-auto" />
                      ) : (
                        <AlertTriangle size={16} className="text-red-600 mx-auto" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {groupStats.length === 0 && (
          <div className="p-8 text-center text-slate-400">
            <p>暂无分组数据，请先导入运单数据</p>
          </div>
        )}
      </div>

      {/* 计算说明 */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-2">计算说明</h4>
        <ol className="text-sm text-blue-800 space-y-1 ml-4 list-decimal">
          <li>按"指派司机时间(日期) + 线路代码 + R3送货单号"分组</li>
          <li>计算同组所有运单的总重量之和</li>
          <li>根据线路代码查找对应的合同价格档位</li>
          <li>根据总重量匹配到对应档位，提取该档位的单价（元/吨）</li>
          <li>单条运单产值 = 汇总取价 × 该运单的发货重量</li>
          <li>同组内所有运单共享同一个汇总取价</li>
          <li>若线路无对应价格或总重量无匹配档位，显示"无匹配价格"</li>
        </ol>
      </div>
    </div>
  );
};

export default ValueCalculation;