import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../utils/api';

export function DashboardStats() {
  const [stats, setStats] = useState([
    {
      icon: 'pending_actions',
      label: 'Pending Receipts',
      value: '0',
      color: 'orange',
      badge: 'ACTION'
    },
    {
      icon: 'check_circle',
      label: 'Approved',
      value: '0',
      color: 'green',
      badge: 'TODAY'
    },
    {
      icon: 'cancel',
      label: 'Rejected',
      value: '0',
      color: 'red',
      badge: 'TODAY'
    },
    {
      icon: 'hourglass_bottom',
      label: 'Expiring (1 Day)',
      value: '0',
      color: 'orange',
      badge: 'WARNING'
    },
    {
      icon: 'block',
      label: 'Services Blocked',
      value: '0',
      color: 'red',
      badge: 'CRITICAL'
    }
  ]);
  const [isLoading, setIsLoading] = useState(true);

  // Check if date is today
  const isToday = (dateString: string): boolean => {
    try {
      const date = new Date(dateString);
      const today = new Date();
      return date.toDateString() === today.toDateString();
    } catch {
      return false;
    }
  };

  // Check if receipt is expiring in 1 day
  const isExpiringInOneDay = (dateString: string): boolean => {
    try {
      const date = new Date(dateString);
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return date.toDateString() === tomorrow.toDateString();
    } catch {
      return false;
    }
  };

  // Fetch dashboard stats
  const fetchDashboardStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return;
      }

      // Fetch pending receipts count
      const pendingResponse = await apiClient.get<{ success: boolean; total?: number; data?: any[] }>('/receipts/pending');
      const pendingCount = pendingResponse.data?.total || (Array.isArray(pendingResponse.data?.data) ? pendingResponse.data.data.length : 0);

      // Fetch approved receipts - show total count
      const approvedResponse = await apiClient.post<{ success: boolean; total?: number; data?: any[] }>('/receipts/approve/list', {
        api_token: token
      });
      // Get total count - use total if available, otherwise count all items
      const approvedCount = approvedResponse.data?.total !== undefined
        ? approvedResponse.data.total
        : (Array.isArray(approvedResponse.data?.data) ? approvedResponse.data.data.length : 0);

      // Fetch rejected receipts - show total count
      const rejectedResponse = await apiClient.get<{ success: boolean; total?: number; data?: any[] }>('/receipts/rejected/list');
      // Get total count - use total if available, otherwise count all items
      const rejectedCount = rejectedResponse.data?.total !== undefined
        ? rejectedResponse.data.total
        : (Array.isArray(rejectedResponse.data?.data) ? rejectedResponse.data.data.length : 0);

      // Calculate expiring receipts (pending receipts expiring in 1 day)
      // Note: This is a placeholder - you may need a specific API endpoint for this
      const expiringCount = Array.isArray(pendingResponse.data?.data)
        ? pendingResponse.data.data.filter((receipt: any) => isExpiringInOneDay(receipt.created_at || ''))
        : 0;

      // Fetch children to check for blocked services and low balances
      const childrenResponse = await apiClient.get<{ success: boolean; data?: any[] }>('/admin/children');
      const children = Array.isArray(childrenResponse.data?.data) ? childrenResponse.data.data : [];
      
      // Count blocked services (children with negative balances or blocked status)
      // Note: This logic may need adjustment based on your actual API response
      const blockedCount = children.filter((child: any) => {
        // Check if child has blocked services or negative balance
        const services = child.services || [];
        return services.some((service: any) => 
          service.status === 'blocked' || 
          (parseFloat(service.balance || '0') < 0)
        );
      }).length;

      setStats([
        {
          icon: 'pending_actions',
          label: 'Pending Receipts',
          value: String(pendingCount),
          color: 'orange',
          badge: 'ACTION'
        },
        {
          icon: 'check_circle',
          label: 'Approved',
          value: String(approvedCount),
          color: 'green',
          badge: 'TODAY'
        },
        {
          icon: 'cancel',
          label: 'Rejected',
          value: String(rejectedCount),
          color: 'red',
          badge: 'TODAY'
        },
        {
          icon: 'hourglass_bottom',
          label: 'Expiring (1 Day)',
          value: String(expiringCount),
          color: 'orange',
          badge: 'WARNING'
        },
        {
          icon: 'block',
          label: 'Services Blocked',
          value: String(blockedCount),
          color: 'red',
          badge: 'CRITICAL'
        }
      ]);
    } catch (err: any) {
      console.error('Error fetching dashboard stats:', err);
      // Keep default values on error
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  const colorClasses = {
    orange: {
      bg: 'bg-orange-50 dark:bg-orange-900/20',
      text: 'text-orange-600',
      badge: 'bg-orange-50 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300 border-orange-100 dark:border-orange-800'
    },
    green: {
      bg: 'bg-green-50 dark:bg-green-900/20',
      text: 'text-green-600',
      badge: 'bg-green-50 text-green-600 dark:bg-green-900/40 dark:text-green-300 border-green-100 dark:border-green-800'
    },
    red: {
      bg: 'bg-red-50 dark:bg-red-900/20',
      text: 'text-red-600',
      badge: 'bg-red-50 text-red-600 dark:bg-red-900/40 dark:text-red-300 border-red-100 dark:border-red-800'
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
      {stats.map((stat, index) => {
        const colors = colorClasses[stat.color as keyof typeof colorClasses];
        return (
          <div 
            key={index}
            className="bg-white dark:bg-[#1e293b] p-5 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-lg transition-all duration-300 group cursor-default"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-2.5 ${colors.bg} ${colors.text} rounded-lg group-hover:scale-110 transition-transform`}>
                <span className="material-symbols-outlined">{stat.icon}</span>
              </div>
              <span 
                className={`${colors.badge} text-[10px] px-2 py-0.5 rounded-full border`}
                style={{ fontWeight: 700 }}
              >
                {stat.badge}
              </span>
            </div>
            <div>
              <div className="text-3xl text-slate-800 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
                {stat.value}
              </div>
              <div className="text-xs text-slate-400 mt-1 uppercase tracking-wide" style={{ fontWeight: 600 }}>
                {stat.label}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
