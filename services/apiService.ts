// API服务配置
const API_BASE_URL = 'http://localhost:3005/api';

// 通用请求函数
async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`API请求失败: ${endpoint}`, error);
    throw error;
  }
}

// 运单相关API
export const waybillApi = {
  // 获取运单列表
  async getWaybills(params?: { search?: string; page?: number; limit?: number }) {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    
    const queryString = queryParams.toString();
    const endpoint = queryString ? `/waybills?${queryString}` : '/waybills';
    
    const response = await apiRequest(endpoint);
    
    // 处理后端返回的数据格式: {success: true, data: {records: [], pagination: {}}}
    if (response.success && response.data && response.data.records) {
      return {
        success: true,
        data: response.data.records,
        pagination: response.data.pagination,
        message: response.message
      };
    }
    
    return response;
  },

  // 获取单个运单详情
  async getWaybillById(id: string) {
    return await apiRequest(`/waybills/${id}`);
  },

  // 删除运单
  async deleteWaybill(id: string) {
    return await apiRequest(`/waybills/${id}`, {
      method: 'DELETE',
    });
  },

  // 更新回单信息
  async updateReceiptInfo(id: string, receiptData: any) {
    return await apiRequest(`/waybills/${id}/receipt`, {
      method: 'PUT',
      body: JSON.stringify(receiptData),
    });
  },
};

// 运价相关API
export const freightPriceApi = {
  // 获取运价列表
  async getFreightPrices(params?: { search?: string; page?: number; limit?: number; sortBy?: string; sortOrder?: string }) {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.append('sortOrder', params.sortOrder);

    const queryString = queryParams.toString();
    const endpoint = queryString ? `/freight/list?${queryString}` : '/freight/list';

    const response = await apiRequest(endpoint);

    // 处理后端返回的数据格式: {success: true, data: {records: [], pagination: {}}}
    if (response.success && response.data && response.data.records) {
      return {
        success: true,
        data: response.data.records,
        pagination: response.data.pagination,
        message: response.message
      };
    }

    return response;
  },
};

// 产值计算API
export const valueCalculationApi = {
  // 重新计算产值
  async recalculateOutput() {
    return await apiRequest('/calculate/output', {
      method: 'POST',
    });
  },
};

// 健康检查
export const healthApi = {
  async check() {
    return await apiRequest('/health');
  },
};

export default apiRequest;