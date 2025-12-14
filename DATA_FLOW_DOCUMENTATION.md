# 运费扣款数据流文档

## 📊 整体架构

```
┌─────────────────────────────────────────────────────────────────────┐
│                    浙江童氏业务管理系统 (Wahaha BMS v9.0)                │
│                      支付结算完整数据流处理方案                      │
└─────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│  第一步：运单管理 (WaybillManagement)                                         │
│  ├─ 页面：运单数据管理                                                        │
│  ├─ 功能：为每条运单添加「回单信息」                                          │
│  └─ 存储位置：Waybill 对象 (src/types.ts)                                     │
│                                                                              │
│      新增数据字段：                                                           │
│      ├─ cargoHasDamage: boolean                                              │
│      │  └─ 说明：是否有货损（true/false）                                    │
│      │                                                                       │
│      ├─ cargoDamageDeductTarget: string                                      │
│      │  └─ 说明：货损扣款对象                                                │
│      │     └─ 可选值：['司机运费扣除', '代理商扣款']                         │
│      │                                                                       │
│      ├─ cargoDamageAmount: number                                            │
│      │  └─ 说明：货损金额（元）                                              │
│      │     └─ 校验：> 0（仅当 cargoHasDamage=true 时必填）                   │
│      │                                                                       │
│      └─ receiptExpressFee: number                                            │
│         └─ 说明：回单快递费代扣金额（元）                                    │
│            └─ 校验：>= 0（可选，但若填写必须是有效数字）                    │
│            └─ 扣除说明：从司机运费中扣除                                     │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│  第二步：调度管理 (DispatchManagement)                                        │
│  ├─ 页面：车辆调度管理                                                        │
│  ├─ 功能：生成调度记录，关联运单，分配支付方式                                │
│  └─ 存储位置：DispatchRecord 对象 (src/types.ts)                              │
│                                                                              │
│      关键数据字段：                                                           │
│      ├─ totalFreight: number                                                 │
│      │  └─ 说明：总运费（元）                                                │
│      │     └─ 计算：huodaiAmount + cashAmount + oilcardAmount + otherAmount  │
│      │                                                                       │
│      ├─ huodaiAmount: number                                                 │
│      │  └─ 说明：货代平台支付金额                                            │
│      │                                                                       │
│      ├─ cashAmount: number                                                   │
│      │  └─ 说明：现金支付金额                                                │
│      │                                                                       │
│      ├─ oilcardAmount: number                                                │
│      │  └─ 说明：油卡支付金额                                                │
│      │                                                                       │
│      ├─ otherAmount: number                                                  │
│      │  └─ 说明：其他支付方式金额                                            │
│      │                                                                       │
│      └─ 运单关联：                                                            │
│         └─ Waybill.dispatchId = DispatchRecord.id                            │
│            └─ 说明：每条运单通过 dispatchId 字段与调度记录建立一对多关系    │
│                                                                              │
│      数据流：[运单1 cargoHasDamage=true cargoDamageAmount=100]              │
│           [运单2 cargoHasDamage=false receiptExpressFee=20]                 │
│                            ↓                                                │
│                   通过 dispatchId 关联                                       │
│                            ↓                                                │
│            DispatchRecord(totalFreight=5000)                                │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│  第三步：支付结算明细 (PaymentSettlement) ⭐⭐⭐ 新增模块                      │
│  ├─ 页面：支付结算明细                                                        │
│  ├─ 功能：自动汇总计算应付金额，显示完整的扣款明细                            │
│  └─ 数据来源：综合 Waybill 和 DispatchRecord 的数据                           │
│                                                                              │
│      核心计算逻辑：                                                           │
│      ┌────────────────────────────────────────────────────────────────┐     │
│      │  应付总额 = 总运费 - 货损总额 - 代扣快递费总额                │     │
│      │                                                                │     │
│      │  其中：                                                        │     │
│      │  ├─ 总运费 = DispatchRecord.totalFreight                      │     │
│      │  │                                                            │     │
│      │  ├─ 货损总额 = ∑(Waybill.cargoDamageAmount                   │     │
│      │  │                当 cargoHasDamage=true)                     │     │
│      │  │           按 cargoDamageDeductTarget 分类统计             │     │
│      │  │                                                            │     │
│      │  └─ 代扣快递费总额 = ∑(Waybill.receiptExpressFee)            │     │
│      │                    （所有运单的快递费求和）                 │     │
│      └────────────────────────────────────────────────────────────────┘     │
│                                                                              │
│      输出数据结构（DispatchPaymentSummary）：                                │
│      {                                                                       │
│        dispatchId: string,              // 调度记录ID                        │
│        totalFreight: number,            // 总运费                            │
│        cargoDamageTotal: number,        // 货损总额                          │
│        cargoDamageDeductTargets: Map,   // 货损分类统计                      │
│        receiptExpressFeeTotal: number,  // 代扣快递费总额                    │
│        actualPayment: number,           // ⭐应付金额（关键字段）            │
│        paymentDetails: [{                // 运单明细                         │
│          waybillId,                                                         │
│          transportId,                                                       │
│          cargoHasDamage,                                                    │
│          cargoDamageAmount,                                                 │
│          cargoDamageDeductTarget,                                           │
│          receiptExpressFee,                                                 │
│          totalDeduction                 // 单条运单总扣款                   │
│        }]                                                                   │
│      }                                                                       │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│  第四步：财务模块 (Finance)                                                   │
│  ├─ 页面：发票与支付管理                                                      │
│  ├─ 功能：使用第三步计算的「应付金额」与发票进行匹配和结算                    │
│  └─ 数据流：                                                                 │
│                                                                              │
│      Invoice (发票)                                                          │
│      ├─ invoiceNo: string                                                   │
│      ├─ amount: number                (发票金额)                            │
│      └─ linkedWaybillId: string       (关联运单)                            │
│                          ↓                                                  │
│                  PaymentSettlement.actualPayment                           │
│                        (应付金额)                                            │
│                          ↓                                                  │
│                  匹配 & 结算逻辑                                             │
│                          ↓                                                  │
│                  Finance 页面进行最终处理                                    │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 📍 数据存储位置速查表

| 数据项 | 存储位置 | 字段名 | 类型 | 说明 |
|--------|---------|--------|------|------|
| **货损判断** | Waybill | `cargoHasDamage` | boolean | true=有货损, false=无货损 |
| **货损金额** | Waybill | `cargoDamageAmount` | number | 单位：元，必须>0 |
| **货损扣款对象** | Waybill | `cargoDamageDeductTarget` | string | "司机运费扣除" \| "代理商扣款" |
| **代扣快递费** | Waybill | `receiptExpressFee` | number | 单位：元，从运费中扣除 |
| **总运费** | DispatchRecord | `totalFreight` | number | 4个支付字段之和 |
| **货代平台支付** | DispatchRecord | `huodaiAmount` | number | 单位：元 |
| **现金支付** | DispatchRecord | `cashAmount` | number | 单位：元 |
| **油卡支付** | DispatchRecord | `oilcardAmount` | number | 单位：元 |
| **其他支付** | DispatchRecord | `otherAmount` | number | 单位：元 |
| **应付金额** | PaymentSettlement | 实时计算 | number | totalFreight - 货损 - 快递费 |

---

## 🔄 完整业务流程示例

### 场景：一笔调度记录的完整支付处理流程

**初始数据：**
```
调度记录 DP001
├─ 总运费：5000 元
├─ 货代平台：2000 元
├─ 现金：1500 元
├─ 油卡：1000 元
├─ 其他：500 元
└─ 关联运单：
   ├─ 运单001：重量 2 吨
   │  ├─ 货损：有，金额 100 元，扣款对象：司机运费扣除
   │  └─ 快递费：20 元
   │
   └─ 运单002：重量 1.5 吨
      ├─ 货损：无
      └─ 快递费：30 元
```

**第一步：运单管理录入**
```
用户进入 WaybillManagement → 选择运单001 → 点击"添加信息"
  → 填写"添加回单信息"弹窗
    ├─ 回单日期：2025-12-10 ✓
    ├─ 回单状态：已提交 ✓
    ├─ 上传回单图片：✓
    ├─ 货损判断：「有货损」 ✓
    │  ├─ 扣款对象：司机运费扣除 ✓
    │  └─ 货损金额：100 ✓
    └─ 代扣快递费：20 ✓
  → 点击"保存并关闭"
  → Waybill 对象更新为：
     {
       id: "W001",
       transportId: "运单001",
       cargoHasDamage: true,
       cargoDamageDeductTarget: "司机运费扣除",
       cargoDamageAmount: 100,
       receiptExpressFee: 20,
       dispatchId: "DP001"  // 关联调度记录（由调度管理模块设置）
     }

类似地，运单002：
  {
    id: "W002",
    transportId: "运单002",
    cargoHasDamage: false,
    cargoDamageAmount: undefined,
    receiptExpressFee: 30,
    dispatchId: "DP001"
  }
```

**第二步：调度管理生成调度记录**
```
用户进入 DispatchManagement → 选择运单001和002 → 点击"生成调度记录"
  → 填写"调度信息录入"弹窗
    ├─ 车牌号、司机等基础信息 ✓
    ├─ 支付方式：
    │  ├─ 货代平台：2000 ✓
    │  ├─ 现金：1500 ✓
    │  ├─ 油卡：1000 ✓
    │  └─ 其他：500 ✓
    │  → 总运费：5000（自动计算）
    ├─ 保证金：200 ✓
    └─ 回单形式：司机快递寄回 ✓
  → 点击"确认保存"
  → DispatchRecord 对象创建：
     {
       id: "DP001",
       dispatchDate: "2025-12-10",
       truckNo: "浙A12345",
       driverName: "张三",
       totalFreight: 5000,
       huodaiAmount: 2000,
       cashAmount: 1500,
       oilcardAmount: 1000,
       otherAmount: 500,
       receiptForm: "司机快递寄回",
       depositAmount: 200
     }
  → Waybill 对象同时更新：
     运单001和002都获得 dispatchId: "DP001"
```

**第三步：支付结算明细自动计算**
```
用户进入 PaymentSettlement
  → 系统自动匹配调度记录 DP001 及其关联运单
  → 计算汇总数据：

  货损统计：
    ├─ 总货损金额：100 元
    │  └─ 司机运费扣除：100 元
    │  └─ 代理商扣款：0 元
    
  代扣快递费统计：
    ├─ 总代扣费：20 + 30 = 50 元
    
  应付金额计算：
    总运费 5000
    - 货损总额 100
    - 代扣快递费 50
    = 应付总额 4850 元
    
  → 用户可以在界面看到：
    ├─ 摘要：DP001 | 张三 | 浙A12345
    │  ├─ 总运费：¥5000.00
    │  ├─ 扣款合计：¥150.00
    │  └─ 应付额：¥4850.00
    │
    └─ 点击展开查看详情：
       ├─ 支付方式分配
       │  ├─ 货代平台：¥2000.00
       │  ├─ 现金：¥1500.00
       │  ├─ 油卡：¥1000.00
       │  └─ 其他：¥500.00
       │
       ├─ 货损扣款明细
       │  ├─ 总货损金额：¥100.00
       │  └─ 司机运费扣除：¥100.00
       │
       ├─ 代扣快递费
       │  └─ 代扣快递费总额：¥50.00
       │
       └─ 关联运单明细表格
          ├─ 运单001 | 有货损 | ¥100 | 司机运费扣除 | ¥20 | ¥120
          └─ 运单002 | 无货损 | ¥0   | -            | ¥30 | ¥30
```

**第四步：财务模块进行最终结算**
```
用户进入 Finance
  → 使用 PaymentSettlement 计算的 应付总额：¥4850
  → 与发票进行匹配
    ├─ 发票金额：¥4850
    → 匹配成功 ✓
  → 状态标记为：MATCHED
  → 后续支付流程可基于此开始处理
```

---

## 🎯 关键设计要点

### 1. **数据存储分离原则**
- **运单维度数据** (Waybill)：货损和快递费信息随运单保存
  - 原因：这些数据在运单回单阶段就被录入，与运单生命周期绑定
  
- **调度维度数据** (DispatchRecord)：总运费和支付方式分配
  - 原因：一个调度可能关联多条运单，支付方式是调度级别的决策

- **汇总计算** (PaymentSettlement)：应付金额动态计算
  - 原因：应付金额需要实时从运单和调度数据推导，避免冗余存储

### 2. **货损扣款对象的差异处理**
```
司机运费扣除：
  应付金额 = totalFreight - cargoDamageAmount
  司机直接从运费中获得减少的金额

代理商扣款：
  应付金额 = totalFreight - cargoDamageAmount （相同）
  但扣款对象是代理商而非司机，便于财务追踪
```

### 3. **快递费扣款的统一处理**
- 无论扣款对象如何，快递费总是从总运费中扣除
- 提示文字统一："代扣快递费从司机运费中扣除"
- 便于后续与发票和资金流对账

### 4. **数据关联的唯一键**
```
Waybill.dispatchId = DispatchRecord.id
  ↓
一个调度可关联多条运单（一对多）
  ↓
PaymentSettlement 通过此关联汇总所有相关数据
```

---

## 📈 后续扩展可能性

1. **支付确认模块**
   - 在 PaymentSettlement 中添加「确认支付」按钮
   - 更新应付金额状态为「已支付」
   - 记录支付日期、实际支付方式等

2. **异常处理**
   - 若发票金额 ≠ 应付金额，标记为需要人工审核
   - 支持手动调整货损或快递费信息

3. **报表导出**
   - 支付结算详情表导出为 Excel
   - 便于财务部门后续处理和审计

4. **与财务系统对接**
   - 直接将应付金额推送到企业财务系统
   - 自动生成会计凭证

---

## 🔐 数据验证检查清单

在支付环节执行时，应检查：

- [ ] 每条运单的 `receiptDate` 已填写
- [ ] 若 `cargoHasDamage=true`，则 `cargoDamageAmount > 0`
- [ ] 若 `receiptExpressFee` 有值，则 `>= 0`
- [ ] DispatchRecord 中 4 个支付字段之和 = `totalFreight`
- [ ] 所有关联运单的 `dispatchId` 指向正确的调度记录
- [ ] 应付金额 = `totalFreight - 货损总额 - 快递费总额`

---

**生成日期**: 2025-12-10  
**版本**: v1.0  
**维护者**: Wahaha BMS 开发团队
