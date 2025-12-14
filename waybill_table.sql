-- 创建数据库
CREATE DATABASE IF NOT EXISTS database_wahaha0924 CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;

-- 使用数据库
USE database_wahaha0924;

-- 创建运单表
CREATE TABLE IF NOT EXISTS waybill (
    -- 基础字段
    id INT PRIMARY KEY AUTO_INCREMENT COMMENT '运单ID，主键自增',
    status VARCHAR(50) NOT NULL COMMENT '当前状态',
    deliveryOrderNo VARCHAR(50) NOT NULL COMMENT '交货单',
    deliveryItemNo VARCHAR(50) COMMENT '交货行项目',
    r3DeliveryNo VARCHAR(50) COMMENT 'R3送货单',
    orderNo VARCHAR(50) COMMENT '订单号',
    transportId VARCHAR(50) NOT NULL UNIQUE COMMENT '运输单号（唯一）',
    companyName VARCHAR(100) COMMENT '公司名称',
    secondaryDispatch VARCHAR(10) COMMENT '二次调度',
    dispatchTime DATETIME COMMENT '调度时间',
    isAssigned VARCHAR(10) COMMENT '是否指派',
    routeCode VARCHAR(20) NOT NULL COMMENT '路线代码',
    routeDescription VARCHAR(100) COMMENT '路线描述',
    destination VARCHAR(100) COMMENT '终点',
    productName VARCHAR(100) COMMENT '产品名称',
    warehouseName VARCHAR(100) COMMENT '仓库名称',
    customerDescription VARCHAR(100) COMMENT '客户描述',
    customerPhone VARCHAR(20) COMMENT '客户电话',
    customerAddress VARCHAR(200) COMMENT '客户地址',
    market VARCHAR(50) COMMENT '市场',
    
    -- 计划数据
    plannedDeliveryTime DATETIME COMMENT '计划发货时间',
    plannedWeight DECIMAL(10,2) COMMENT '计划发货重量',
    plannedQuantity DECIMAL(10,2) COMMENT '计划发货件数',
    
    -- 实际发货数据
    quantity INT NOT NULL COMMENT '发货数量',
    weight DECIMAL(10,2) NOT NULL COMMENT '发货重量',
    costCreationDate DATETIME COMMENT '成本创建日期',
    palletMark VARCHAR(50) COMMENT '带板标记',
    outboundType VARCHAR(50) COMMENT '出库类型',
    
    -- 司机和车辆信息
    assignedDriverCode VARCHAR(20) COMMENT '指派司机代码',
    assignedDriverTime DATETIME COMMENT '指派司机时间',
    driverCode VARCHAR(20) COMMENT '司机代码',
    driverName VARCHAR(50) COMMENT '司机姓名',
    driverPhone VARCHAR(20) COMMENT '司机手机',
    truckNo VARCHAR(20) COMMENT '车牌号',
    
    -- 物流状态
    shippingPostDate DATETIME COMMENT '发货过账日期',
    pickupConfirmDate DATETIME COMMENT '提货确认日期',
    theoreticalDistance VARCHAR(10) COMMENT '理论里程',
    latestArrivalDate DATETIME COMMENT '最晚到达日期',
    arrivalDate DATETIME COMMENT '送达时间',
    arrivalExceptionReason VARCHAR(100) COMMENT '送达异常原因',
    arrivalExceptionNote VARCHAR(100) COMMENT '送达异常备注',
    actualArrivalDate DATETIME COMMENT '实际送达日期',
    arrivalOffsetDays VARCHAR(10) COMMENT '送达偏移天数',
    detentionMark VARCHAR(10) COMMENT '压车标记',
    unloadingTime TIME COMMENT '卸货时间',
    receiptTime DATETIME COMMENT '回单时间',
    
    -- 系统字段
    importDate DATETIME NOT NULL COMMENT '导入日期',
    dispatchId VARCHAR(50) COMMENT '关联调度记录ID',
    
    -- 回单信息字段
    receiptDate DATE COMMENT '回单日期',
    receiptDateDisplay VARCHAR(20) COMMENT '回单日期显示格式',
    receiptStatus VARCHAR(20) COMMENT '回单提交状态（已提交/未提交/部分提交）',
    receiptImageName VARCHAR(200) COMMENT '回单图片文件名',
    receiptImageUrl TEXT COMMENT '回单图片URL或Base64',
    
    -- 货损和扣款字段
    cargoHasDamage TINYINT(1) COMMENT '货损判断（无货损/有货损）',
    cargoDamageDeductTarget VARCHAR(50) COMMENT '货损扣款对象（司机运费扣除/代理商扣款）',
    cargoDamageAmount DECIMAL(10,2) COMMENT '货损金额（> 0）',
    
    -- 回单快递费扣款字段
    receiptExpressFee DECIMAL(10,2) COMMENT '回单快递费（需从运费中扣除）',
    
    -- 产值计算结果
    unitPrice DECIMAL(10,2) COMMENT '单价',
    calculatedValue DECIMAL(10,2) COMMENT '单条产值',
    
    -- V10.0产品产值计算
    groupKey VARCHAR(100) COMMENT '分组键：日期_路线代码_R3单号',
    summaryUnitPrice DECIMAL(10,2) COMMENT '汇总取价（同组运单共享）',
    singleProductValue DECIMAL(10,2) COMMENT '单单产值 = summaryUnitPrice × weight'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 添加唯一索引
ALTER TABLE waybill ADD UNIQUE INDEX idx_transportId (transportId);

-- 添加常用查询索引
ALTER TABLE waybill ADD INDEX idx_routeCode (routeCode);
ALTER TABLE waybill ADD INDEX idx_deliveryOrderNo (deliveryOrderNo);
ALTER TABLE waybill ADD INDEX idx_r3DeliveryNo (r3DeliveryNo);
ALTER TABLE waybill ADD INDEX idx_importDate (importDate);