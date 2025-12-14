import React, { useState } from 'react';
import { BarChart3 } from 'lucide-react';

const Statistics: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<'day' | 'week' | 'month' | 'year'>('month');

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center">
              <BarChart3 className="mr-2 text-blue-600" size={24} />
              统计分析
            </h2>
            <p className="text-sm text-slate-500 mt-1">按时间维度统计毛利数据，预留业务扩展接口</p>
          </div>
        </div>
      </div>

      {/* 时间维度选择 */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="font-bold text-slate-800 mb-4">毛利统计维度</h3>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setSelectedPeriod('day')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              selectedPeriod === 'day'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            按日统计
          </button>
          <button
            onClick={() => setSelectedPeriod('week')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              selectedPeriod === 'week'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            按周统计
          </button>
          <button
            onClick={() => setSelectedPeriod('month')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              selectedPeriod === 'month'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            按月统计
          </button>
          <button
            onClick={() => setSelectedPeriod('year')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              selectedPeriod === 'year'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            按年统计
          </button>
        </div>
      </div>

      {/* 预留扩展区域 */}
      <div className="bg-slate-50 rounded-xl border-2 border-dashed border-slate-300 p-8">
        <div className="text-center">
          <BarChart3 size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500 font-medium">统计图表与数据表格</p>
          <p className="text-sm text-slate-400 mt-2">选择的时间维度：<span className="font-bold">{selectedPeriod === 'day' ? '日' : selectedPeriod === 'week' ? '周' : selectedPeriod === 'month' ? '月' : '年'}</span></p>
          <p className="text-xs text-slate-400 mt-4">此处为功能扩展预留区域，可挂载毛利统计图表、数据表格和导出功能</p>
        </div>
      </div>

      {/* 功能说明 */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-2">功能说明</h4>
        <ul className="text-sm text-blue-800 space-y-1 ml-4 list-disc">
          <li>支持按日/周/月/年维度统计毛利数据</li>
          <li>可展示各维度的毛利总额、平均毛利率等指标</li>
          <li>支持趋势图表展示与数据导出功能</li>
          <li>预留与其它模块（运单、调度、发票）的数据聚合接口</li>
        </ul>
      </div>
    </div>
  );
};

export default Statistics;
