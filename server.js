//          }
//        }
//        
//        // 计算单条运单产值
//        if (summaryUnitPrice !== null) {
//          singleProductValue = summaryUnitPrice * (parseFloat(waybill.weight) || 0);
//        }
//      }
//      
//      return {
//        ...waybill,
//        group_key: groupKey,
//        summary_unit_price: summaryUnitPrice,
//        single_product_value: singleProductValue
//      };
//    });
//    
//    res.json(successResponse({
//      waybills: calculatedWaybills,
//      totalCalculated: calculatedWaybills.length
//    }, '产值计算完成'));
//    
//  } catch (error) {
//    console.error('产值计算错误:', error);
//    res.status(500).json(errorResponse(
//      '产值计算失败',
//      500,
//      {
//        errorType: error.code || 'CALCULATION_ERROR',
//        message: error.message
//      }
//    ));
//  } finally {
//    await connection.end();
//  }
//}));
//
// 全局错误处理
//app.use((error, req, res, next) => {
//  console.error('未捕获的异常:', error);
//  res.status(500).json(errorResponse('服务器内部错误', 500));
//});
//
// 启动服务器
//const server = app.listen(PORT, () => {
//  console.log('✅===================================================');
//  console.log('🚀 娃哈系统后端服务启动成功！');
//  console.log(`   主机: http://localhost:${PORT}`);
//  console.log(`   环境: ${process.env.NODE_ENV || 'development'}`);
//  console.log('---------------------------------------------------');
//  console.log('📦 可用API接口:');
//  console.log(`   🌡️  健康检查: http://localhost:${PORT}/api/health`);
//  console.log(`   🔗 数据库检查: http://localhost:${PORT}/api/health/db`);
//  console.log(`   📊 运单列表: http://localhost:${PORT}/api/waybills`);
//  console.log(`   💰 产值计算: http://localhost:${PORT}/api/calculate/output`);
//  console.log('✅===================================================');
//});
//
// 处理服务器启动错误
//server.on('error', (err) => {
//  if (err.code === 'EADDRINUSE') {
//    console.error(`❌ 错误: 端口 ${PORT} 已被占用`);
//  } else {
//    console.error('❌ 服务器启动失败:', err);
//  }
//  process.exit(1);
//});
//
// 优雅关闭处理
//const gracefulShutdown = (signal) => {
//  console.log(`\n收到 ${signal} 信号，开始优雅关闭...`);
//  server.close(() => {
//    console.log('HTTP 服务器已关闭');
//    process.exit(0);
//  });
//};
//
//process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
//process.on('SIGINT', () => gracefulShutdown('SIGINT'));
