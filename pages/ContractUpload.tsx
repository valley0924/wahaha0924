import React, { useState, useEffect } from 'react';
import { Upload, FileText, Plus, Trash2, Check, X } from 'lucide-react';
import { Contract, PriceRange } from '../types';

const ContractUpload: React.FC = () => {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'complete'>('idle');
  const [searchTerm, setSearchTerm] = useState('');
  const [log, setLog] = useState<string[]>([]);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);

  // 分页和排序状态
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState('route_code');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC');
  const [pagination, setPagination] = useState<any>(null);
  const [limit] = useState(20);

  // Form state for adding new contract
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    routeCode: '',
    routeName: '',
    priceRanges: [
      { minWeight: 0, maxWeight: 5, pricePerTon: 0, description: '5吨以下' },
      { minWeight: 5, maxWeight: 9, pricePerTon: 0, description: '9吨以下' },
      { minWeight: 9, maxWeight: 12, pricePerTon: 0, description: '12吨以下' },
      { minWeight: 12, maxWeight: 22, pricePerTon: 0, description: '22吨以下' },
      { minWeight: 22, maxWeight: null, pricePerTon: 0, description: '22吨以上' }
    ]
  });

  // 从后端获取数据
  const fetchContracts = async () => {
    try {
      setLoading(true);
      // 构建查询参数
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: limit.toString(),
        sortBy,
        sortOrder
      });

      if (searchTerm.trim()) {
        params.append('search', searchTerm.trim());
      }

      const response = await fetch(`http://localhost:3005/api/freight/list?${params}`);
      const result = await response.json();

      if (result.success && result.data.records) {
        // 转换后端数据格式为前端格式
        const convertedContracts: Contract[] = result.data.records.map((record: any) => ({
          id: record.route_code, // 使用route_code作为id
          routeCode: record.route_code,
          routeName: record.route_desc || '',
          priceRanges: [
            record.price_5t_below ? { minWeight: 0, maxWeight: 5, pricePerTon: parseFloat(record.price_5t_below) || 0, description: '5吨以下' } : null,
            record.price_9t_below ? { minWeight: 5, maxWeight: 9, pricePerTon: parseFloat(record.price_9t_below) || 0, description: '9吨以下' } : null,
            record.price_12t_below ? { minWeight: 9, maxWeight: 12, pricePerTon: parseFloat(record.price_12t_below) || 0, description: '12吨以下' } : null,
            record.price_22t_below ? { minWeight: 12, maxWeight: 22, pricePerTon: parseFloat(record.price_22t_below) || 0, description: '22吨以下' } : null,
            record.price_22t_above ? { minWeight: 22, maxWeight: null, pricePerTon: parseFloat(record.price_22t_above) || 0, description: '22吨以上' } : null,
          ].filter(Boolean) as PriceRange[],
          importDate: record.create_time ? new Date(record.create_time).toISOString().split('T')[0] : '',
          createdBy: 'System'
        }));
        setContracts(convertedContracts);
        setPagination(result.data.pagination);
      }
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 组件加载时获取数据
  useEffect(() => {
    fetchContracts();
  }, [currentPage, sortBy, sortOrder]);

  // 搜索处理
  const handleSearch = () => {
    setCurrentPage(1);
    fetchContracts();
  };

  // 排序处理
  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
    setCurrentPage(1);
  };

  // 分页处理
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // 排序图标组件
  const SortIcon = ({ field }: { field: string }) => {
    if (sortBy !== field) return null;
    return (
      <span className="ml-1">
        {sortOrder === 'ASC' ? '↑' : '↓'}
      </span>
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    setUploadedFile(file.name);
    setStatus('analyzing');
    setLog([]);

    try {
      // 创建FormData上传文件
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);

      const response = await fetch('http://localhost:3005/api/freight/import', {
        method: 'POST',
        body: formDataUpload,
      });

      const result = await response.json();

      if (result.success) {
        setLog([
          `导入成功！`,
          `总记录: ${result.data.statistics.total}`,
          `新增: ${result.data.statistics.inserted}`,
          `更新: ${result.data.statistics.updated}`,
          `错误: ${result.data.statistics.errors}`,
          `成功率: ${result.data.statistics.successRate}`
        ]);
        // 重新获取数据
        await fetchContracts();
      } else {
        setLog([`导入失败: ${result.message}`]);
      }
    } catch (error) {
      setLog([`上传失败: ${String(error)}`]);
    } finally {
      setStatus('complete');
    }
  };

  const handleAddContract = async () => {
    if (!formData.routeCode.trim()) {
      alert('请填写线路代码');
      return;
    }

    try {
      const updateData: any = {
        route_desc: formData.routeName,
      };

      // 只添加有价格的数据
      formData.priceRanges.forEach(range => {
        if (range.pricePerTon > 0) {
          if (range.minWeight === 0 && range.maxWeight === 5) {
            updateData.price_5t_below = range.pricePerTon;
          } else if (range.minWeight === 5 && range.maxWeight === 9) {
            updateData.price_9t_below = range.pricePerTon;
          } else if (range.minWeight === 9 && range.maxWeight === 12) {
            updateData.price_12t_below = range.pricePerTon;
          } else if (range.minWeight === 12 && range.maxWeight === 22) {
            updateData.price_22t_below = range.pricePerTon;
          } else if (range.minWeight === 22 && range.maxWeight === null) {
            updateData.price_22t_above = range.pricePerTon;
          }
        }
      });

      const response = await fetch(`http://localhost:3005/api/freight/${formData.routeCode}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      const result = await response.json();

      if (result.success) {
        alert('保存成功！');
        resetForm();
        await fetchContracts();
      } else {
        alert(`保存失败: ${result.message}`);
      }
    } catch (error) {
      alert(`保存失败: ${String(error)}`);
    }
  };

  const handleDeleteContract = async (routeCode: string) => {
    if (!confirm('确定要删除这条记录吗？')) return;

    try {
      const response = await fetch(`http://localhost:3005/api/freight/${routeCode}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        alert('删除成功！');
        await fetchContracts();
      } else {
        alert(`删除失败: ${result.message}`);
      }
    } catch (error) {
      alert(`删除失败: ${String(error)}`);
    }
  };

  const handlePriceRangeChange = (index: number, field: keyof PriceRange, value: any) => {
    const updated = [...formData.priceRanges];
    updated[index] = { ...updated[index], [field]: field === 'pricePerTon' ? parseFloat(value) || 0 : value };
    setFormData({ ...formData, priceRanges: updated });
  };

  const resetForm = () => {
    setShowForm(false);
    setFormData({
      routeCode: '',
      routeName: '',
      priceRanges: [
        { minWeight: 0, maxWeight: 5, pricePerTon: 0, description: '5吨以下' },
        { minWeight: 5, maxWeight: 9, pricePerTon: 0, description: '9吨以下' },
        { minWeight: 9, maxWeight: 12, pricePerTon: 0, description: '12吨以下' },
        { minWeight: 12, maxWeight: 22, pricePerTon: 0, description: '22吨以下' },
        { minWeight: 22, maxWeight: null, pricePerTon: 0, description: '22吨以上' }
      ]
    });
    setStatus('idle');
    setLog([]);
    setUploadedFile(null);
  };

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-6">
      {/* Import Section */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center">
          <Upload className="mr-2 text-blue-600" /> 数据导入
        </h2>

        {/* Upload Area */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            上传价格表文件 (Excel)
          </label>
          <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
            <FileText className="mx-auto mb-2 text-slate-400" size={40} />
            <label className="cursor-pointer">
              <span className="text-blue-600 font-medium hover:underline">选择文件</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
                disabled={status === 'analyzing'}
              />
            </label>
            <p className="text-sm text-slate-500 mt-2">支持 .xlsx 和 .xls 格式</p>
            {uploadedFile && (
              <p className="text-sm text-green-600 mt-2 font-medium">
                已选择: {uploadedFile}
              </p>
            )}
          </div>
        </div>

        {/* Status Indicator */}
        {status === 'analyzing' && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="text-sm text-blue-700 font-medium">正在上传文件...</span>
            </div>
          </div>
        )}

        {/* Results Log */}
        {status === 'complete' && log.length > 0 && (
          <div className="bg-slate-50 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-800 flex items-center">
                <Check className="mr-2 text-green-600" size={18} />
                导入结果摘要
              </h3>
              <button
                onClick={resetForm}
                className="text-slate-500 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1">
              {log.map((entry, idx) => (
                <div key={idx} className="text-sm text-slate-700 py-1 border-b border-slate-200 last:border-b-0">
                  {entry}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex space-x-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={status === 'analyzing'}
            className="flex items-center justify-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-300 font-medium"
          >
            <Upload size={18} className="mr-2" />
            {status === 'analyzing' ? '处理中...' : '上传文件'}
          </button>
          {status === 'complete' && (
            <button
              onClick={resetForm}
              className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
            >
              新增上传
            </button>
          )}
        </div>
      </div>

      {/* Add New Contract Section */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-800 flex items-center">
            <Plus className="mr-2 text-green-600" /> 新增/编辑价格数据
          </h2>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center"
            >
              <Plus size={18} className="mr-2" /> 新增
            </button>
          )}
        </div>

        {showForm && (
          <div className="border border-slate-200 rounded-lg p-4 mb-4 bg-slate-50">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  线路代码 <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={formData.routeCode}
                  onChange={(e) => setFormData({ ...formData, routeCode: e.target.value })}
                  placeholder="如: MF0046"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  线路名称
                </label>
                <input
                  type="text"
                  value={formData.routeName}
                  onChange={(e) => setFormData({ ...formData, routeName: e.target.value })}
                  placeholder="如: 安溪县"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Price Ranges */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">价格段</label>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 px-3 py-2 text-left">重量范围</th>
                      <th className="border border-slate-300 px-3 py-2 text-left">描述</th>
                      <th className="border border-slate-300 px-3 py-2 text-right">价格/吨</th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData.priceRanges.map((range, idx) => (
                      <tr key={idx}>
                        <td className="border border-slate-300 px-3 py-2">
                          {range.minWeight} - {range.maxWeight !== null ? range.maxWeight : '∞'} 吨
                        </td>
                        <td className="border border-slate-300 px-3 py-2">
                          <input
                            type="text"
                            value={range.description || ''}
                            onChange={(e) => handlePriceRangeChange(idx, 'description', e.target.value)}
                            className="w-full px-2 py-1 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            placeholder="如: 5吨以下"
                          />
                        </td>
                        <td className="border border-slate-300 px-3 py-2">
                          <input
                            type="number"
                            step="0.01"
                            value={range.pricePerTon || ''}
                            onChange={(e) => handlePriceRangeChange(idx, 'pricePerTon', e.target.value)}
                            className="w-full px-2 py-1 border border-slate-200 rounded text-right focus:outline-none focus:ring-1 focus:ring-blue-500"
                            placeholder="0.00"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex space-x-3 justify-end">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleAddContract}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                保存
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Contract List */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-800">价格数据列表</h3>
          <div className="flex items-center space-x-2">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="搜索：线路代码、线路名称或价格"
              className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            <button
              onClick={handleSearch}
              className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              搜索
            </button>
            <button
              onClick={() => { setSearchTerm(''); setCurrentPage(1); fetchContracts(); }}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50"
              title="清除搜索"
            >
              清除
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-slate-500">加载中...</p>
          </div>
        ) : contracts.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 border-b-2 border-slate-300">
                    <th
                      className="border border-slate-300 px-4 py-3 text-left font-semibold cursor-pointer hover:bg-slate-200"
                      onClick={() => handleSort('route_code')}
                    >
                      路线代码 <SortIcon field="route_code" />
                    </th>
                    <th
                      className="border border-slate-300 px-4 py-3 text-left font-semibold cursor-pointer hover:bg-slate-200"
                      onClick={() => handleSort('route_desc')}
                    >
                      线路描述 <SortIcon field="route_desc" />
                    </th>
                    <th
                      className="border border-slate-300 px-4 py-3 text-center font-semibold cursor-pointer hover:bg-slate-200"
                      onClick={() => handleSort('price_5t_below')}
                    >
                      5吨以下 <SortIcon field="price_5t_below" />
                    </th>
                    <th
                      className="border border-slate-300 px-4 py-3 text-center font-semibold cursor-pointer hover:bg-slate-200"
                      onClick={() => handleSort('price_9t_below')}
                    >
                      9吨以下 <SortIcon field="price_9t_below" />
                    </th>
                    <th
                      className="border border-slate-300 px-4 py-3 text-center font-semibold cursor-pointer hover:bg-slate-200"
                      onClick={() => handleSort('price_12t_below')}
                    >
                      12吨以下 <SortIcon field="price_12t_below" />
                    </th>
                    <th
                      className="border border-slate-300 px-4 py-3 text-center font-semibold cursor-pointer hover:bg-slate-200"
                      onClick={() => handleSort('price_22t_below')}
                    >
                      22吨以下 <SortIcon field="price_22t_below" />
                    </th>
                    <th
                      className="border border-slate-300 px-4 py-3 text-center font-semibold cursor-pointer hover:bg-slate-200"
                      onClick={() => handleSort('price_22t_above')}
                    >
                      22吨以上 <SortIcon field="price_22t_above" />
                    </th>
                    <th className="border border-slate-300 px-4 py-3 text-center font-semibold">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {contracts.map((contract) => {
                    // 按标准顺序建立价格映射: 5吨, 9吨, 12吨, 22吨, 22+
                    const priceMap: { [key: string]: number } = {};
                    contract.priceRanges.forEach(pr => {
                      if (pr.minWeight === 0 && pr.maxWeight === 5) priceMap['5'] = pr.pricePerTon;
                      else if (pr.minWeight === 5 && pr.maxWeight === 9) priceMap['9'] = pr.pricePerTon;
                      else if (pr.minWeight === 9 && pr.maxWeight === 12) priceMap['12'] = pr.pricePerTon;
                      else if (pr.minWeight === 12 && pr.maxWeight === 22) priceMap['22'] = pr.pricePerTon;
                      else if (pr.minWeight === 22 && pr.maxWeight === null) priceMap['22+'] = pr.pricePerTon;
                    });
                    return (
                      <tr key={contract.id} className="border-b border-slate-200 hover:bg-slate-50">
                        <td className="border border-slate-300 px-4 py-3 font-semibold text-slate-800">{contract.routeCode}</td>
                        <td className="border border-slate-300 px-4 py-3 text-slate-700">{contract.routeName || '-'}</td>
                        <td className="border border-slate-300 px-4 py-3 text-center">{priceMap['5'] !== undefined ? `¥${priceMap['5'].toFixed(2)}` : '-'}</td>
                        <td className="border border-slate-300 px-4 py-3 text-center">{priceMap['9'] !== undefined ? `¥${priceMap['9'].toFixed(2)}` : '-'}</td>
                        <td className="border border-slate-300 px-4 py-3 text-center">{priceMap['12'] !== undefined ? `¥${priceMap['12'].toFixed(2)}` : '-'}</td>
                        <td className="border border-slate-300 px-4 py-3 text-center">{priceMap['22'] !== undefined ? `¥${priceMap['22'].toFixed(2)}` : '-'}</td>
                        <td className="border border-slate-300 px-4 py-3 text-center">{priceMap['22+'] !== undefined ? `¥${priceMap['22+'].toFixed(2)}` : '-'}</td>
                        <td className="border border-slate-300 px-4 py-3 text-center">
                          <button
                            onClick={() => handleDeleteContract(contract.routeCode)}
                            className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-colors"
                            title="删除"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 分页 */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-slate-500">
                  显示 {((pagination.currentPage - 1) * pagination.recordsPerPage) + 1} 到 {Math.min(pagination.currentPage * pagination.recordsPerPage, pagination.totalRecords)} 条，共 {pagination.totalRecords} 条
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                    disabled={!pagination.hasPrevPage}
                    className="px-3 py-1 text-sm border border-slate-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
                  >
                    上一页
                  </button>

                  {/* 页码按钮 */}
                  {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                    const pageNum = Math.max(1, Math.min(pagination.totalPages - 4, pagination.currentPage - 2)) + i;
                    if (pageNum > pagination.totalPages) return null;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`px-3 py-1 text-sm border rounded-md ${
                          pageNum === pagination.currentPage
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                    disabled={!pagination.hasNextPage}
                    className="px-3 py-1 text-sm border border-slate-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
                  >
                    下一页
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 text-slate-500">
            <FileText className="mx-auto mb-3 text-slate-300" size={40} />
            <p className="font-medium mb-1">暂无价格数据</p>
            <p className="text-sm">请上传文件或手动添加价格数据</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContractUpload;
