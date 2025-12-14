/**
 * 产值计算服务模块 (V10.0)
 * 
 * 功能说明：
 * 1. 按"指派司机时间的日期 + 线路代码 + R3送货单单号"分组
 * 2. 计算同组运单的总重量
 * 3. 根据合同中的价格档位匹配取价
 * 4. 计算单条运单的产值
 */

import { Waybill, Contract, PriceRange } from '../types';

/**
 * 分组键生成器
 * @param waybill 运单
 * @returns 分组键，格式："YYYY-MM-DD_routeCode_r3DeliveryNo"
 */
export const generateGroupKey = (waybill: Waybill): string => {
  // 提取指派司机时间的日期部分（YYYY-MM-DD）
  const assignedDate = waybill.assignedDriverTime
    ? waybill.assignedDriverTime.split(' ')[0]
    : 'UNKNOWN';
  
  const routeCode = waybill.routeCode || 'UNKNOWN';
  const r3No = waybill.r3DeliveryNo || 'UNKNOWN';
  
  return `${assignedDate}_${routeCode}_${r3No}`;
};

/**
 * 分组运单数据
 * @param waybills 运单列表
 * @returns Map<分组键, 运单数组>
 */
export const groupWaybills = (waybills: Waybill[]): Map<string, Waybill[]> => {
  const groups = new Map<string, Waybill[]>();
  
  waybills.forEach(waybill => {
    const key = generateGroupKey(waybill);
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(waybill);
  });
  
  return groups;
};

/**
 * 计算同组运单的总重量
 * @param groupWaybills 同组运单
 * @returns 总重量（吨）
 */
export const calculateGroupTotalWeight = (groupWaybills: Waybill[]): number => {
  return groupWaybills.reduce((sum, w) => sum + (parseFloat(w.weight) || 0), 0);
};

/**
 * 根据总重量和价格档位匹配单价
 * @param totalWeight 总重量
 * @param priceRanges 价格档位数组
 * @returns 匹配的单价，如果无匹配返回 null
 */
export const matchPriceRange = (
  totalWeight: number,
  priceRanges: PriceRange[]
): number | null => {
  // 按最小重量从小到大排序，确保匹配逻辑正确
  const sorted = [...priceRanges].sort((a, b) => a.minWeight - b.minWeight);
  
  for (const range of sorted) {
    const withinMin = totalWeight >= range.minWeight;
    const withinMax = range.maxWeight === null || totalWeight <= range.maxWeight;
    
    if (withinMin && withinMax) {
      return range.pricePerTon;
    }
  }
  
  return null; // 无匹配档位
};

/**
 * 根据合同查找对应线路的价格档位
 * @param routeCode 线路代码
 * @param contracts 合同列表
 * @returns 对应线路的价格档位，如果无对应线路返回 null
 */
export const findContractByRouteCode = (
  routeCode: string,
  contracts: Contract[]
): Contract | null => {
  return contracts.find(c => c.routeCode === routeCode) || null;
};

/**
 * 计算单条运单的产值
 * @param unitPrice 汇总取价（单价/吨）
 * @param weight 运单重量（吨）
 * @returns 产值
 */
export const calculateSingleProductValue = (
  unitPrice: number | null,
  weight: number
): number | null => {
  if (unitPrice === null || unitPrice === undefined) {
    return null;
  }
  return unitPrice * weight;
};

/**
 * 主要计算函数：为所有运单添加产值信息
 * @param waybills 运单列表
 * @param contracts 合同列表
 * @returns 添加了产值信息的运单列表
 */
export const calculateWaybillValues = (
  waybills: Waybill[],
  contracts: Contract[]
): Waybill[] => {
  // 第1步：分组运单
  const groups = groupWaybills(waybills);
  
  // 第2步：为每个分组计算取价和产值
  const result = waybills.map(waybill => {
    const groupKey = generateGroupKey(waybill);
    const groupWaybills = groups.get(groupKey) || [];
    
    // 计算同组总重量
    const totalWeight = calculateGroupTotalWeight(groupWaybills);
    
    // 根据线路代码查找合同
    const contract = findContractByRouteCode(waybill.routeCode, contracts);
    
    let summaryUnitPrice: number | null = null;
    let singleProductValue: number | null = null;
    
    if (contract) {
      // 根据总重量匹配价格档位
      summaryUnitPrice = matchPriceRange(totalWeight, contract.priceRanges);
      
      // 计算单条产值
      if (summaryUnitPrice !== null) {
        singleProductValue = calculateSingleProductValue(
          summaryUnitPrice,
          waybill.weight || 0
        );
      }
    }
    
    return {
      ...waybill,
      groupKey,
      summaryUnitPrice: summaryUnitPrice || undefined,
      singleProductValue: singleProductValue || undefined,
    };
  });
  
  return result;
};

/**
 * 获取分组统计信息（用于调试和UI展示）
 * @param waybills 运单列表
 * @param contracts 合同列表
 * @returns 分组统计信息
 */
export interface GroupStatistics {
  groupKey: string;
  count: number;
  totalWeight: number;
  routeCode: string;
  r3DeliveryNo: string | undefined;
  summaryUnitPrice: number | null;
  totalValue: number | null;
  hasMatchedContract: boolean;
  missingPriceCount: number;
}

export const getGroupStatistics = (
  waybills: Waybill[],
  contracts: Contract[]
): GroupStatistics[] => {
  const groups = groupWaybills(waybills);
  const stats: GroupStatistics[] = [];
  
  groups.forEach((groupWaybills, groupKey) => {
    const totalWeight = calculateGroupTotalWeight(groupWaybills);
    const routeCode = groupWaybills[0]?.routeCode || 'UNKNOWN';
    const r3DeliveryNo = groupWaybills[0]?.r3DeliveryNo;
    
    const contract = findContractByRouteCode(routeCode, contracts);
    const summaryUnitPrice = contract
      ? matchPriceRange(totalWeight, contract.priceRanges)
      : null;
    
    const totalValue = summaryUnitPrice
      ? groupWaybills.reduce((sum, w) => {
          const value = calculateSingleProductValue(summaryUnitPrice, parseFloat(w.weight) || 0);
          return sum + (value || 0);
        }, 0)
      : null;
    
    const missingPriceCount = groupWaybills.filter(
      w => w.summaryUnitPrice === undefined
    ).length;
    
    stats.push({
      groupKey,
      count: groupWaybills.length,
      totalWeight,
      routeCode,
      r3DeliveryNo,
      summaryUnitPrice,
      totalValue,
      hasMatchedContract: !!contract,
      missingPriceCount,
    });
  });
  
  return stats;
};

/**
 * 校验函数：检查是否所有运单都有匹配的价格
 * @param waybills 运单列表
 * @returns 校验结果
 */
export interface ValidationResult {
  isValid: boolean;
  totalWaybills: number;
  priced: number;
  unpriced: number;
  messages: string[];
}

export const validateCalculations = (waybills: Waybill[]): ValidationResult => {
  const messages: string[] = [];
  const unpriced = waybills.filter(w => w.summaryUnitPrice === undefined);
  
  if (unpriced.length > 0) {
    const uniqRoutes = new Set(unpriced.map(w => w.routeCode));
    messages.push(
      `发现 ${unpriced.length} 条运单无匹配价格，涉及线路: ${Array.from(uniqRoutes).join(', ')}`
    );
  }
  
  return {
    isValid: unpriced.length === 0,
    totalWaybills: waybills.length,
    priced: waybills.length - unpriced.length,
    unpriced: unpriced.length,
    messages,
  };
};
