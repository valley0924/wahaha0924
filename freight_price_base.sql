-- 运价基础资料表
CREATE TABLE freight_price_base (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
    route_code VARCHAR(20) NOT NULL UNIQUE COMMENT '路线代码，唯一非空',
    route_desc VARCHAR(50) NULL COMMENT '线路描述，允许为空',
    price_5t_below DECIMAL(10,2) NOT NULL COMMENT '5吨以下运价',
    price_9t_below DECIMAL(10,2) NOT NULL COMMENT '9吨以下运价',
    price_12t_below DECIMAL(10,2) NOT NULL COMMENT '12吨以下运价',
    price_22t_below DECIMAL(10,2) NOT NULL COMMENT '22吨以下运价',
    price_22t_above DECIMAL(10,2) NULL COMMENT '22吨以上运价，允许为空',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='运价基础资料表';

-- 为route_code创建唯一索引
CREATE UNIQUE INDEX idx_route_code ON freight_price_base(route_code);