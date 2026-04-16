import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../utils/api';

interface ApiChild {
  child_id: string | number;
  child_name: string;
  services?: Array<{
    service_id: string | number;
    service_name: string;
    sub_service_name?: string;
    balance?: string | number;
    remaining_days?: string | number;
    days_remaining?: string | number;
    status?: string;
    [key: string]: any;
  }>;
  [key: string]: any;
}

interface ApiChildrenResponse {
  success: boolean;
  data?: ApiChild[];
}

export function ServiceBlocks() {
  const [blocks, setBlocks] = useState<Array<{ name: string; balance: string; services: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Parse balance
  const parseBalance = (balance: string | number | undefined): number => {
    if (balance === undefined || balance === null) return 0;
    if (typeof balance === 'number') return balance;
    const parsed = parseFloat(String(balance));
    return isNaN(parsed) ? 0 : parsed;
  };

  // Fetch blocked services
  const fetchBlockedServices = useCallback(async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return;
      }

      const response = await apiClient.get<ApiChildrenResponse>('/admin/children');
      
      if (response.data.success === true && Array.isArray(response.data.data)) {
        const blockedServices: Array<{ name: string; balance: string; services: string }> = [];
        
        response.data.data.forEach((child) => {
          const services = child.services || [];
          const blockedServiceList: string[] = [];
          let totalNegativeBalance = 0;
          
          services.forEach((service: any) => {
            const balance = parseBalance(service.balance || service.remaining_days || service.days_remaining);
            
            // Check if service is blocked (negative balance or blocked status)
            if (balance < 0 || service.status === 'blocked') {
              const serviceName = service.sub_service_name || service.service_name || 'Service';
              blockedServiceList.push(serviceName);
              if (balance < 0) {
                totalNegativeBalance += balance;
              }
            }
          });
          
          if (blockedServiceList.length > 0) {
            const servicesText = blockedServiceList.length > 2
              ? `Blocked: ${blockedServiceList.slice(0, 2).join(', ')} +${blockedServiceList.length - 2} more`
              : `Blocked: ${blockedServiceList.join(', ')}`;
            
            blockedServices.push({
              name: child.child_name || 'N/A',
              balance: totalNegativeBalance < 0 ? `-$${Math.abs(totalNegativeBalance).toFixed(2)}` : '$0.00',
              services: servicesText
            });
          }
        });
        
        // Limit to 3 for dashboard
        setBlocks(blockedServices.slice(0, 3));
      }
    } catch (err: any) {
      console.error('Error fetching blocked services:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlockedServices();
  }, [fetchBlockedServices]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-slate-800 dark:text-slate-200 flex items-center gap-2 text-base" style={{ fontWeight: 700 }}>
          <span className="material-symbols-outlined text-red-500 text-[20px]">report</span>
          Service Blocks
        </h3>
        <span className="text-[10px] tracking-wide uppercase text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded" style={{ fontWeight: 700 }}>
          {blocks.length} Active
        </span>
      </div>
      
      <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
        {isLoading ? (
          <div className="p-8 text-center">
            <span className="material-symbols-outlined text-[32px] text-slate-400 animate-spin mb-3 block">sync</span>
            <p className="text-sm text-slate-500">Loading blocked services...</p>
          </div>
        ) : blocks.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500">No blocked services</p>
          </div>
        ) : (
          blocks.map((block, index) => (
          <div 
            key={index} 
            className={`p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group ${index < blocks.length - 1 ? 'border-b border-slate-50 dark:border-slate-800' : ''}`}
          >
            <div className="flex items-start gap-4">
              <div className="h-10 w-10 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[20px]">block</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between">
                  <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                    {block.name}
                  </p>
                  <span className="text-xs text-red-500" style={{ fontWeight: 700 }}>
                    {block.balance}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">{block.services}</p>
              </div>
              <span className="material-symbols-outlined text-slate-300 group-hover:text-[#2563eb] text-[18px] self-center">
                chevron_right
              </span>
            </div>
          </div>
          ))
        )}
      </div>
    </div>
  );
}
