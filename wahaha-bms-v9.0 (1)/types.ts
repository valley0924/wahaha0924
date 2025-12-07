
// Data Status Enums
export enum CargoStatus {
  NORMAL = '正常送达',
  DAMAGED = '破损',
  LOST = '丢失'
}

export enum ReceiptStatus {
  RETRIEVED = '已获取',
  NOT_RETRIEVED = '未获取',
  SENT_TO_HQ = '寄总部盖章',
  MAILED_BACK = '已寄回',
  DISPUTED = '有争议'
}

export enum DamageHandling {
  NONE = '无',
  DEDUCT_FREIGHT = '从运费中扣除',
  INSURANCE = '走保险'
}

// Entity Interfaces

// Table 1: Waybill Details (Enhanced for V9.0)
export interface Waybill {
  id: string; // Internal UUID
  
  // Core Fields (Imported)
  status: string; // 当前状态
  deliveryOrderNo: string; // 交货单
  deliveryItemNo?: string; // 交货行项目
  r3DeliveryNo?: string; // 1r3送货单
  orderNo?: string; // 订单号
  transportId: string; // 运输单号 (Unique)
  companyName?: string; // 公司名称
  secondaryDispatch?: string; // 二次调度
  dispatchTime?: string; // 调度时间
  isAssigned?: string; // 是否指派
  routeCode: string; // 路线代码
  routeDescription?: string; // 路线描述
  destination?: string; // 终点
  productName?: string; // 产品名称
  warehouseName?: string; // 仓库名称
  customerDescription?: string; // 客户描述
  customerPhone?: string; // 客户电话
  customerAddress?: string; // 客户地址
  market?: string; // 市场
  
  // Planning Data
  plannedDeliveryTime?: string; // 计划发货时间
  plannedWeight?: number; // 计划发货重量
  plannedQuantity?: number; // 计划发货件数
  
  // Actual Shipping Data
  quantity: number; // 发货数量
  weight: number; // 发货重量
  costCreationDate?: string; // 成本创建日期
  palletMark?: string; // 带板标记
  outboundType?: string; // 出库类型
  
  // Driver & Vehicle Info (From Import)
  assignedDriverCode?: string; // 指派司机代码
  driverCode?: string; // 司机代码
  driverName?: string; // 司机姓名
  driverPhone?: string; // 司机手机
  truckNo?: string; // 车牌号
  
  // Logistics Status
  shippingPostDate?: string; // 发货过账日期
  pickupConfirmDate?: string; // 提货确认日期
  theoreticalDistance?: string; // 理论里程
  latestArrivalDate?: string; // 最晚到达日期
  arrivalDate?: string; // 送达时间
  arrivalExceptionReason?: string; // 送达异常原因
  arrivalExceptionNote?: string; // 送达异常备注
  actualArrivalDate?: string; // 实际送达日期
  arrivalOffsetDays?: string; // 送达偏移天数
  detentionMark?: string; // 压车标记
  unloadingTime?: string; // 卸货时间
  receiptTime?: string; // 回单时间

  // System Fields
  importDate: string;
  dispatchId?: string; // Linked Dispatch Record (Internal System ID)
  
  // Value Calculation Results
  unitPrice?: number;
  calculatedValue?: number; // 单条产值
}

// Table 2: Dispatch Record
export interface DispatchRecord {
  id: string; // 调度记录ID (Main Key)
  truckNo: string; // 车牌号
  driverName: string;
  driverPhone: string;
  dispatchDate: string;
  isSecondaryDispatch: boolean; // 一次/二次调车
  
  // Status & Financials
  cargoStatus: CargoStatus;
  damageHandling: DamageHandling;
  deductionAmount: number; // 扣款金额
  deductionReason: string; // 扣款原因
  
  receiptStatus: ReceiptStatus;
  receiptImages: string[]; // URLs/Base64
  
  totalWeight: number; // Aggregate from linked Waybills
  totalValue: number; // Aggregate from linked Waybills
}

// Table 4: Calculation Result (Snapshot)
export interface CalculationResult {
  id: string;
  dispatchId: string;
  periodStart: string;
  periodEnd: string;
  totalValue: number;
  averagePrice: number; // 整车平均价
}

// Table 8: Invoice Data
export interface Invoice {
  id: string;
  invoiceNo: string; // 发票号 (Unique Key)
  deliveryOrderNo: string; // 交货单号 for linking
  amount: number;
  status: 'PENDING' | 'MATCHED' | 'PAID';
  linkedWaybillId?: string;
}

export interface ContractPrice {
  routeCode: string;
  pricePerTon: number;
}
