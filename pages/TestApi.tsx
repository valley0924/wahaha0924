import React, { useEffect, useState } from 'react';
import { waybillApi } from '../services/apiService';

const TestApi: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        console.log('🔄 开始调用运单API...');
        const response = await waybillApi.getWaybills({ limit: 10 });
        console.log('📦 API响应:', response);
        setData(response);
        setError(null);
      } catch (err) {
        console.error('❌ API调用失败:', err);
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div>
      <h1>API Test</h1>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
};

export default TestApi;