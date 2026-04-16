import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../utils/api';

interface ApiChild {
  child_id: string | number;
  child_name: string;
  services?: Array<{
    service_id: string | number;
    service_name: string;
    balance?: string | number;
    remaining_days?: string | number;
    days_remaining?: string | number;
    [key: string]: any;
  }>;
  [key: string]: any;
}

interface ApiChildrenResponse {
  success: boolean;
  data?: ApiChild[];
}

export function LowBalances() {
  const [balances, setBalances] = useState<Array<{ name: string; amount: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Parse balance/days remaining
  const parseBalance = (balance: string | number | undefined): number => {
    if (balance === undefined || balance === null) return 0;
    if (typeof balance === 'number') return balance;
    const parsed = parseFloat(String(balance));
    return isNaN(parsed) ? 0 : parsed;
  };

  // Fetch low balance children
  const fetchLowBalances = useCallback(async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return;
      }

      const response = await apiClient.get<ApiChildrenResponse>('/admin/children');
      
      if (response.data.success === true && Array.isArray(response.data.data)) {
        const lowBalanceChildren: Array<{ name: string; amount: string }> = [];
        
        response.data.data.forEach((child) => {
          const services = child.services || [];
          let minBalance = Infinity;
          
          services.forEach((service: any) => {
            const balance = parseBalance(service.balance || service.remaining_days || service.days_remaining);
            if (balance > 0 && balance < 5 && balance < minBalance) {
              minBalance = balance;
            }
          });
          
          if (minBalance < Infinity && minBalance > 0) {
            lowBalanceChildren.push({
              name: child.child_name || 'N/A',
              amount: `$${minBalance.toFixed(2)}`
            });
          }
        });
        
        // Sort by amount (lowest first) and limit to 4
        lowBalanceChildren.sort((a, b) => parseFloat(a.amount.replace('$', '')) - parseFloat(b.amount.replace('$', '')));
        setBalances(lowBalanceChildren.slice(0, 4));
      }
    } catch (err: any) {
      console.error('Error fetching low balances:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLowBalances();
  }, [fetchLowBalances]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-slate-800 dark:text-slate-200 flex items-center gap-2 text-base" style={{ fontWeight: 700 }}>
          <span className="material-symbols-outlined text-orange-400 text-[20px]">account_balance_wallet</span>
          Low Balances
        </h3>
        <button className="text-xs text-[#2563eb] hover:text-[#1d4ed8] transition-colors" style={{ fontWeight: 600 }}>
          View All
        </button>
      </div>
      
      <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-5">
        {isLoading ? (
          <div className="py-8 text-center">
            <span className="material-symbols-outlined text-[32px] text-slate-400 animate-spin mb-3 block">sync</span>
            <p className="text-sm text-slate-500">Loading low balances...</p>
          </div>
        ) : balances.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-500">No low balances found</p>
          </div>
        ) : (
          <ul className="space-y-4">
            {balances.map((balance, index) => (
            <li key={index} className="flex items-center justify-between text-sm group cursor-pointer">
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-orange-400 group-hover:scale-150 transition-transform"></div>
                <span className="text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors" style={{ fontWeight: 500 }}>
                  {balance.name}
                </span>
              </div>
              <span className="font-mono text-orange-600 bg-orange-50 dark:bg-orange-900/20 px-2 py-0.5 rounded text-xs" style={{ fontWeight: 700 }}>
                {balance.amount}
              </span>
            </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
