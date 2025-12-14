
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
  assignedDriverTime?: string; // 指派司机时间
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
  
  // Receipt Info Fields (V9.0 Enhancement)
  receiptDate?: string; // 回单日期 (yyyy-mm-dd)
  receiptDateDisplay?: string; // 回单日期显示格式
  receiptStatus?: string; // 回单提交状态（已提交/未提交/部分提交）
  receiptImageName?: string | null; // 回单图片文件名
  receiptImageUrl?: string | null; // 回单图片URL或Base64
  
  // Cargo Damage & Deduction Fields (V9.0 New)
  cargoHasDamage?: boolean; // 货损判断（无货损/有货损）
  cargoDamageDeductTarget?: string; // 货损扣款对象（司机运费扣除/代理商扣款）
  cargoDamageAmount?: number; // 货损金额（> 0）
  
  // Receipt Express Fee Deduction Field (V9.0 New)
  receiptExpressFee?: number; // 回单快递费（需从运费中扣除）
  
  // Value Calculation Results
  unitPrice?: number;
  calculatedValue?: number; // 单条产值
  
  // V10.0 Product Value Calculation
  groupKey?: string; // 分组键：日期_路线代码_R3单号
  summaryUnitPrice?: number; // 汇总取价（同组运单共享）
  singleProductValue?: number; // 单单产值 = summaryUnitPrice × weight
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

  // Payment Fields (V9.0 Redesign) - 4个固定字段
  huodaiAmount?: number; // 货代平台支付
  cashAmount?: number; // 现金支付
  oilcardAmount?: number; // 油卡支付
  otherAmount?: number; // 其他支付
  totalFreight?: number; // 总运费（自动计算 = sum of 4 fields）
  
  // Receipt & Deposit Fields
  receiptForm?: string; // 回单形式：司机快递寄回 / 货主快递寄回 / 统一提供验收单 / 其他
  depositAmount?: number; // 保证金（默认200元）
  // ERP TS 单号，用于对接外部 ERP 系统
  tsNumber?: string;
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

// Price Range Interface
export interface PriceRange {
  minWeight: number;      // 最小重量
  maxWeight: number;      // 最大重量 (null = 无上限)
  pricePerTon: number;    // 价格/吨
  description?: string;   // 例如: "5吨以下", "9吨以下"
}

// Table: Contract Data (Price Table)
export interface Contract {
  id: string;
  routeCode: string; // 线路代码 (e.g., MF0046, MF0028)
  routeName?: string; // 线路名称 (e.g., 安溪县)
  
  // Price Tiers
  priceRanges: PriceRange[]; // 价格段数组 [{minWeight, maxWeight, pricePerTon}]
  
  // System Fields
  importDate: string; // 导入日期
  createdBy?: string; // 创建人
  lastModified?: string; // 最后修改日期
}
