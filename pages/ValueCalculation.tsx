import React, { useState, useMemo, useContext } from 'react';
import { RefreshCw, Calculator, AlertTriangle, BarChart3, CheckCircle } from 'lucide-react';
import { AppContext } from '../App';
import { GroupStatistics, ValidationResult } from '../types';
import { getGroupStatistics, validateCalculations } from '../services/valueCalculationService';
import { valueCalculationApi } from '../services/apiService';

const ValueCalculation: React.FC = () => {
  const context = useContext(AppContext);
  const [isCalculating, setIsCalculating] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [calculationResult, setCalculationResult] = useState<any>(null);

  if (!context) return null;
  const { waybills, setWaybills, contracts } = context;

  /**
   * 执行产值计算
   */
  const handleRecalculate = async () => {
    setIsCalculating(true);
    try {
      // 调用后端API进行计算
      const response = await valueCalculationApi.recalculateOutput();
      
      if (response.success && response.data.waybills) {
        // 更新运单数据
        setWaybills(response.data.waybills);
        setCalculationResult(response.data);
        
        // 如果有缺失价格的线路，显示详细提示
        if (response.data.summary && response.data.summary.missingPriceRoutes && response.data.summary.missingPriceRoutes.length > 0) {
          const missingRoutes = response.data.summary.missingPriceRoutes.join(', ');
          alert(`产值计算完成！\n\n⚠️ 发现 ${response.data.summary.missingPriceCount} 个线路无价格配置：\n${missingRoutes}\n\n请前往"运价管理"页面添加这些线路的价格数据。`);
        }
      }
      
      // 短暂延迟以显示加载动画
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.error('产值计算失败:', error);
      alert('产值计算失败，请查看控制台了解详细信息');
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
          <div className="flex-1">
            <p className="text-sm font-semibold text-yellow-800">
              ⚠️ 存在未配置价格的线路
            </p>
            {validationResult.messages.map((msg, i) => (
              <p key={i} className="text-sm text-yellow-700 mt-1">{msg}</p>
            ))}
            <div className="mt-3">
              <p className="text-xs text-yellow-600">请前往"运价管理"页面添加以下线路的价格数据</p>
            </div>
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
                        <div>
                          <span className="text-red-600">无匹配价格</span>
                          <p className="text-xs text-slate-500">线路: {stat.routeCode}</p>
                        </div>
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

      {/* 计算结果摘要 */}
      {calculationResult && calculationResult.summary && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h4 className="font-semibold text-green-900 mb-2 flex items-center">
            <CheckCircle className="mr-2" size={18} />
            计算结果摘要
          </h4>
          <div className="grid grid-cols-2 gap-4 text-sm text-green-800">
            <div>
              <p>总分组数: {calculationResult.summary.totalGroups}</p>
              <p>成功分组数: {calculationResult.summary.calculatedGroups}</p>
              <p>成功率: {calculationResult.summary.successRate}</p>
            </div>
            <div>
              <p>处理运单数: {calculationResult.summary.totalWaybills}</p>
              <p>更新记录数: {calculationResult.summary.updatedRecords}</p>
            </div>
          </div>
          {calculationResult.summary.missingPriceCount > 0 && (
            <div className="mt-3 p-2 bg-yellow-100 rounded">
              <p className="text-xs font-semibold text-yellow-800">⚠️ 缺失价格的线路 ({calculationResult.summary.missingPriceCount}个):</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {calculationResult.summary.missingPriceRoutes.map((route: string) => (
                  <span key={route} className="px-2 py-1 bg-yellow-200 text-yellow-800 text-xs rounded">
                    {route}
                  </span>
                ))}
              </div>
              {calculationResult.summary.missingPriceDetails && calculationResult.summary.missingPriceDetails.length > 0 && (
                <div className="mt-2 text-xs text-yellow-700">
                  <p className="font-semibold mb-1">详细情况:</p>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-yellow-200">
                        <th className="p-1 text-left">线路代码</th>
                        <th className="p-1 text-center">运单数</th>
                        <th className="p-1 text-center">总重量(吨)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {calculationResult.summary.missingPriceDetails.map((detail: any) => (
                        <tr key={detail.routeCode}>
                          <td className="p-1 font-mono">{detail.routeCode}</td>
                          <td className="p-1 text-center">{detail.waybillCount}</td>
                          <td className="p-1 text-center">{detail.totalWeight}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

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