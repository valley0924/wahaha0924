import React from 'react';

const BasePriceManagement: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">基价管理</h2>
          <p className="text-sm text-slate-500 mt-1">此页面为基价管理空框架，预留组件挂载与数据接入点。</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <p className="text-sm text-slate-500">可在此处接入基价配置组件、合同价格表或上传接口。</p>
      </div>
    </div>
  );
};

export default BasePriceManagement;
