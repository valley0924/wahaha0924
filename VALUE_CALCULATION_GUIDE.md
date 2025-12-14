# 产值计算模块 (V10.0) - 完整实现文档

## 📋 功能概述

本模块实现了浙江童氏业务管理系统的产值计算功能，支持按多维度分组、汇总取价、自动计算产值。

### 核心业务流程

```
运单数据 (包含指派司机时间、路线代码、R3单号、发货重量)
    ↓
[分组] 按"指派司机时间的日期 + 路线代码 + R3送货单号"分组
    ↓
[汇总] 计算同组运单的总重量
    ↓
[取价] 根据线路代码查找合同，按总重量匹配价格档位，提取单价
    ↓
[计算] 单条运单产值 = 汇总取价 × 该运单的发货重量
    ↓
在运单管理列表中展示"汇总取价"和"单单产值"
```

---

## 🏗️ 技术架构

### 1. 新增类型定义 (`types.ts`)

```typescript
interface Waybill {
  // ... existing fields ...
  
  // V10.0 Product Value Calculation
  groupKey?: string;           // 分组键：日期_路线代码_R3单号
  summaryUnitPrice?: number;   // 汇总取价（同组运单共享）
  singleProductValue?: number; // 单单产值 = summaryUnitPrice × weight
}
```

### 2. 核心计算服务 (`services/valueCalculationService.ts`)

**主要函数：**

| 函数 | 用途 | 输入 | 输出 |
|------|------|------|------|
| `generateGroupKey(waybill)` | 生成分组键 | Waybill | string (`YYYY-MM-DD_routeCode_r3No`) |
| `groupWaybills(waybills)` | 分组运单 | Waybill[] | Map<groupKey, Waybill[]> |
| `calculateGroupTotalWeight(group)` | 计算同组总重量 | Waybill[] | number |
| `matchPriceRange(weight, ranges)` | 匹配价格档位 | number, PriceRange[] | number \| null |
| `findContractByRouteCode(code, contracts)` | 查找合同 | string, Contract[] | Contract \| null |
| `calculateSingleProductValue(price, weight)` | 计算单条产值 | number, number | number \| null |
| `calculateWaybillValues(waybills, contracts)` | **主函数：完整计算** | Waybill[], Contract[] | Waybill[] |
| `getGroupStatistics(waybills, contracts)` | 分组统计信息 | Waybill[], Contract[] | GroupStatistics[] |
| `validateCalculations(waybills)` | 校验结果 | Waybill[] | ValidationResult |

### 3. 产值计算页面 (`pages/ValueCalculation.tsx`)

**主要功能：**
- 显示"重新计算产值"按钮
- 显示汇总统计信息（总数、已取价数、总产值、平均产值）
- 校验提示（显示无匹配价格的线路）
- 分组统计表（展开/隐藏）
- 计算说明和逻辑

### 4. 运单管理列表扩展 (`pages/WaybillManagement.tsx`)

**新增列：**
- "指派司机时间" - 用于分组的关键字段
- "汇总取价(元/吨)" - 同组运单共享的单价
- "单单产值(元)" - 该运单的产值 = 汇总取价 × 发货重量

**列显示逻辑：**
```
汇总取价：
  - 有匹配价格：显示 ¥XXX.XX (蓝色粗体)
  - 无匹配价格：显示 "无匹配价格" (红色)

单单产值：
  - 已计算：显示 ¥XXX.XX (绿色粗体)
  - 未计算：显示 "-" (灰色)
```

---

## 🔄 详细计算流程

### 分组规则

**分组键格式：** `YYYY-MM-DD_routeCode_r3DeliveryNo`

**示例：**
```
运单1: assignedDriverTime=2025-05-01 08:30:00, routeCode=MF0046, r3DeliveryNo=002224647207216083
运单2: assignedDriverTime=2025-05-01 09:15:00, routeCode=MF0046, r3DeliveryNo=002224647207216083
运单3: assignedDriverTime=2025-05-01 08:30:00, routeCode=MF0028, r3DeliveryNo=002224648207216089

分组结果：
组1: 2025-05-01_MF0046_002224647207216083 → [运单1, 运单2]  // 同日期、同路线、同R3号
组2: 2025-05-01_MF0028_002224648207216089 → [运单3]          // 路线不同
```

### 汇总取价匹配

**价格档位查询流程：**

1. **查找合同**
   ```typescript
   contract = contracts.find(c => c.routeCode === "MF0046")
   // 结果：合同对象，包含 priceRanges 数组
   ```

2. **匹配档位**
   ```typescript
   总重量 = 15 吨
   price_ranges = [
     { minWeight: 0, maxWeight: 5, pricePerTon: 264.52 },
     { minWeight: 5, maxWeight: 9, pricePerTon: 264.52 },
     { minWeight: 9, maxWeight: 12, pricePerTon: 264.52 },
     { minWeight: 12, maxWeight: 22, pricePerTon: 241.18 },  ← 15吨落在此档位
     { minWeight: 22, maxWeight: null, pricePerTon: 233.4 }
   ]
   
   匹配规则: 15 >= 12 && 15 <= 22 → 匹配档位4
   提取单价: 241.18 元/吨
   ```

3. **分配给同组运单**
   ```typescript
   运单1.summaryUnitPrice = 241.18  // 同组共享
   运单2.summaryUnitPrice = 241.18
   ```

### 产值计算

**单条运单产值：**
```typescript
singleProductValue = summaryUnitPrice × weight

示例：
运单1: summaryUnitPrice=241.18, weight=2.5吨
      singleProductValue = 241.18 × 2.5 = 602.95元

运单2: summaryUnitPrice=241.18, weight=12.5吨
      singleProductValue = 241.18 × 12.5 = 3014.75元

组合产值 = 602.95 + 3014.75 = 3617.70元
```

---

## 📊 数据流展示

### 校验结果

```typescript
ValidationResult {
  isValid: boolean,           // 是否所有运单都有匹配价格
  totalWaybills: number,      // 总运单数
  priced: number,             // 已取价的运单数
  unpriced: number,           // 未取价的运单数
  messages: string[]          // 错误信息列表
}

示例：
{
  isValid: false,
  totalWaybills: 100,
  priced: 95,
  unpriced: 5,
  messages: [
    "发现 5 条运单无匹配价格，涉及线路: MF9999"
  ]
}
```

### 分组统计

```typescript
GroupStatistics {
  groupKey: string,           // 分组键
  count: number,              // 该组运单数
  totalWeight: number,        // 该组总重量
  routeCode: string,          // 路线代码
  r3DeliveryNo?: string,      // R3送货单号
  summaryUnitPrice: number | null,  // 汇总取价
  totalValue: number | null,  // 该组总产值
  hasMatchedContract: boolean, // 是否有匹配的合同
  missingPriceCount: number   // 缺少价格的运单数
}
```

---

## 🎯 使用指南

### 第1步：导入运单数据

1. 进入"基础数据导入"页面
2. 选择"运单数据导入"
3. 上传包含以下字段的 Excel 文件：
   - 指派司机时间（格式：YYYY-MM-DD HH:mm:ss）
   - 路线代码（如：MF0046、MF0028）
   - R3送货单单号
   - 发货重量（吨）
   - 其他运单信息

### 第2步：确保合同数据完整

1. 进入"合同管理"页面
2. 确保所有常用的路线代码都有对应的价格档位
3. 价格档位应该覆盖预期的重量范围

### 第3步：计算产值

**方式1：自动计算**
- 运单数据导入时自动触发计算
- 系统自动添加 `summaryUnitPrice` 和 `singleProductValue` 字段

**方式2：手动重新计算**
1. 进入"产值计算"模块
2. 点击"重新计算产值"按钮
3. 系统会重新执行计算流程

### 第4步：查看结果

**在产值计算模块：**
- 查看汇总统计卡片（总数、已取价、总产值、平均产值）
- 点击"展开统计"查看分组详情
- 查看校验提示（如有无匹配价格的线路）

**在运单管理列表：**
- 查看新增的"汇总取价"和"单单产值"列
- 蓝色：有匹配价格
- 红色：无匹配价格

---

## ⚠️ 校验与提示

### 场景1：所有运单都有匹配价格

```
UI 显示：
✓ 汇总统计：总运单100条，已取价100条 (100%)
✓ 总产值：¥512,345.67
✓ 平均产值/单：¥5,123.46
✓ 列表中所有"汇总取价"都显示为蓝色数值
```

### 场景2：部分运单无匹配价格

```
UI 显示：
⚠️ 黄色警告框：
   "存在未配置价格的线路"
   "发现 5 条运单无匹配价格，涉及线路: MF9999"

✓ 汇总统计：总运单100条，已取价95条 (95%)
✓ 总产值：¥489,123.45 (只计算已取价的)
✓ 列表中无匹配的运单显示红色"无匹配价格"

→ 建议：
  1. 进入"合同管理"添加MF9999的价格档位
  2. 重新计算产值
```

### 场景3：某些运单缺少关键字段

```
可能原因：
- 缺少"指派司机时间"字段 → 无法分组
- 缺少"路线代码"字段 → 无法查找合同
- 缺少"发货重量"字段 → 无法计算产值
- 缺少"R3送货单号"字段 → 分组不完整

处理方式：
1. 检查导入的 Excel 文件
2. 补齐缺失字段
3. 重新导入（选择"覆盖重复项"）
4. 重新计算产值
```

---

## 🔧 技术细节

### 性能优化

1. **使用 useMemo 缓存计算结果**
   ```typescript
   const groupStats = useMemo<GroupStatistics[]>(() => {
     return getGroupStatistics(waybills, contracts);
   }, [waybills, contracts]);
   ```

2. **避免重复分组**
   - 分组操作只在输入数据变化时执行
   - 利用 Map 数据结构加速查询

3. **支持大批量数据**
   - 时间复杂度：O(n) for grouping, O(n*m) for matching (m = price ranges)
   - 即使有 10,000+ 运单也能快速计算

### 扩展性

1. **支持添加新的分组维度**
   ```typescript
   // 修改 generateGroupKey 函数即可支持新的分组规则
   const generateGroupKey = (waybill: Waybill): string => {
     // 例如：添加客户维度
     return `${date}_${routeCode}_${r3No}_${customerId}`;
   };
   ```

2. **支持自定义价格匹配逻辑**
   ```typescript
   // 修改 matchPriceRange 函数即可改变匹配策略
   ```

3. **支持导出分组统计**
   ```typescript
   // GroupStatistics 数据可直接导出为 Excel
   ```

---

## 📚 API 参考

### calculateWaybillValues(waybills, contracts)

**功能：** 主计算函数，为所有运单添加产值信息

**参数：**
- `waybills` (Waybill[]): 运单列表
- `contracts` (Contract[]): 合同列表

**返回值：**
- Waybill[] 带有以下新增字段的运单列表：
  - `groupKey`: 分组键
  - `summaryUnitPrice`: 汇总取价 (元/吨)
  - `singleProductValue`: 单单产值 (元)

**使用示例：**
```typescript
const calculatedWaybills = calculateWaybillValues(waybills, contracts);
setWaybills(calculatedWaybills);
```

### validateCalculations(waybills)

**功能：** 校验所有运单是否都有匹配的价格

**参数：**
- `waybills` (Waybill[]): 运单列表

**返回值：**
```typescript
{
  isValid: boolean,
  totalWaybills: number,
  priced: number,
  unpriced: number,
  messages: string[]
}
```

**使用示例：**
```typescript
const validation = validateCalculations(waybills);
if (!validation.isValid) {
  console.warn(validation.messages);
}
```

---

## 🐛 常见问题

**Q: 为什么某些运单显示"无匹配价格"？**
A: 可能的原因：
1. 合同管理中缺少该路线代码的价格档位
2. 同组总重量超出了所有价格档位的范围
解决：进入合同管理添加或修改价格档位

**Q: 为什么重新计算后数值没有变化？**
A: 可能的原因：
1. 运单数据未改变
2. 合同数据未改变
建议：修改运单的发货重量或指派司机时间后再重新计算

**Q: 能否支持按其他维度分组（如客户、司机）？**
A: 可以！修改 `generateGroupKey` 函数即可支持任何分组维度，无需改动其他代码

**Q: 产值数据如何导出？**
A: 在运单管理列表点击"导出 Excel"，新增的"汇总取价"和"单单产值"列会自动包含在导出文件中

---

## ✅ 完成清单

- ✅ 扩展 Waybill 类型（新增 groupKey、summaryUnitPrice、singleProductValue）
- ✅ 创建产值计算服务模块（valueCalculationService.ts）
- ✅ 实现分组逻辑（generateGroupKey、groupWaybills）
- ✅ 实现汇总取价逻辑（matchPriceRange、calculateGroupTotalWeight）
- ✅ 实现产值计算逻辑（calculateWaybillValues）
- ✅ 实现校验逻辑（validateCalculations）
- ✅ 实现分组统计（getGroupStatistics）
- ✅ 创建产值计算页面（ValueCalculation.tsx）
- ✅ 更新运单管理列表（WaybillManagement.tsx）
- ✅ 添加新字段展示（汇总取价、单单产值、指派司机时间）
- ✅ 编译测试和验证
- ✅ UI 样式和交互完善

---

**文档版本：** V10.0
**最后更新：** 2025-12-10
**开发状态：** ✅ 完成并可部署

