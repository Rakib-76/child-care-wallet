import React, { useState, useEffect, useCallback, useMemo } from 'react';
import apiClient from '../../utils/api';
import { fetchServicesList, ApiService } from '../../services/servicesApi';

interface UsageHistoryTableProps {
  searchQuery: string;
  service: string;
  dateRange: string;
}

interface UsageRecord {
  date: string;
  childName: string;
  childInitials: string;
  grade: string;
  service: string;
  serviceColor: string;
  status: 'used' | 'not-used';
  avatarColor: string;
}

interface ApiUsageHistoryRecord {
  date?: string;
  child_id?: string | number;
  child_name?: string;
  grade?: string;
  class?: string;
  service?: string;
  service_name?: string;
  status?: string | number | boolean;
  is_checked?: boolean | number;
  is_used?: boolean | number;
  used?: boolean | number;
  [key: string]: any;
}

interface ApiUsageHistoryResponse {
  success?: boolean;
  data?: ApiUsageHistoryRecord[];
  usage_history?: ApiUsageHistoryRecord[];
  records?: ApiUsageHistoryRecord[];
  total?: number;
  message?: string;
  [key: string]: any;
}

export function UsageHistoryTable({ searchQuery, service, dateRange }: UsageHistoryTableProps) {
  const [records, setRecords] = useState<UsageRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [servicesList, setServicesList] = useState<ApiService[]>([]);

  // Generate initials from name
  const generateInitials = (name: string): string => {
    if (!name) return 'NA';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Get avatar color by index
  const getColorByIndex = (index: number): string => {
    const colors = ['blue', 'purple', 'cyan', 'indigo', 'teal', 'pink'];
    return colors[index % colors.length];
  };

  // Get service color by service name
  const getServiceColor = (serviceName: string): string => {
    const name = serviceName.toLowerCase();
    if (name.includes('lunch')) return 'indigo';
    if (name.includes('bus')) return 'orange';
    if (name.includes('aftercare') || name.includes('after')) return 'rose';
    if (name.includes('enrichment')) return 'emerald';
    return 'indigo';
  };

  // Parse date range from "Oct 01 - Oct 24, 2023" to { from_date: "2023-10-01", to_date: "2023-10-24" }
  const parseDateRange = (dateRangeStr: string): { from_date: string; to_date: string } | null => {
    try {
      // Format: "Oct 01 - Oct 24, 2023" or "Oct 01 - Oct 24, 2023"
      const parts = dateRangeStr.split(' - ');
      if (parts.length !== 2) {
        // Try to parse as single date or default to today
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        return { from_date: todayStr, to_date: todayStr };
      }

      const [startPart, endPart] = parts;
      const endMatch = endPart.match(/(\w+)\s+(\d+),\s+(\d+)/);
      if (!endMatch) {
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        return { from_date: todayStr, to_date: todayStr };
      }

      const [, endMonth, endDay, year] = endMatch;
      const startMatch = startPart.match(/(\w+)\s+(\d+)/);
      if (!startMatch) {
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        return { from_date: todayStr, to_date: todayStr };
      }

      const [, startMonth, startDay] = startMatch;

      const monthMap: { [key: string]: string } = {
        'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04',
        'May': '05', 'Jun': '06', 'Jul': '07', 'Aug': '08',
        'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
      };

      const startMonthNum = monthMap[startMonth] || '01';
      const endMonthNum = monthMap[endMonth] || '01';

      const fromDate = `${year}-${startMonthNum}-${startDay.padStart(2, '0')}`;
      const toDate = `${year}-${endMonthNum}-${endDay.padStart(2, '0')}`;

      return { from_date: fromDate, to_date: toDate };
    } catch (e) {
      // Default to today if parsing fails
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      return { from_date: todayStr, to_date: todayStr };
    }
  };

  // Get service ID from service name/key
  const getServiceIdFromKey = useCallback((serviceKey: string, services: ApiService[]): number | null => {
    if (!serviceKey || serviceKey === '') return null;

    const key = serviceKey.toLowerCase();
    const service = services.find(s => {
      const sName = (s.name || '').toLowerCase();
      if (key === 'lunch') {
        return sName.includes('lunch');
      } else if (key === 'bus') {
        return sName.includes('bus') || sName.includes('transport');
      } else if (key === 'aftercare') {
        return sName.includes('aftercare') || sName.includes('after') || sName.includes('care');
      } else if (key === 'enrichment') {
        return sName.includes('enrichment');
      }
      return false;
    });

    if (service) {
      const serviceId = typeof service.id === 'string' ? parseInt(service.id, 10) : service.id;
      return isNaN(serviceId) ? null : serviceId;
    }

    return null;
  }, []);

  // Format date from API format to display format
  const formatDisplayDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch (e) {
      return dateString;
    }
  };

  // Fetch usage history from API
  const fetchUsageHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Fetch services list to map service names to IDs
      const services = await fetchServicesList();
      setServicesList(services);

      // Parse date range
      let dateRangeObj = parseDateRange(dateRange);
      if (!dateRangeObj) {
        // Fallback to last 30 days if parsing fails
        const today = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(today.getDate() - 30);
        const todayStr = today.toISOString().split('T')[0];
        const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];
        dateRangeObj = { from_date: thirtyDaysAgoStr, to_date: todayStr };
      }

      // Prepare request body
      const requestBody: {
        from_date: string;
        to_date: string;
        service_id?: number;
        sub_service_id?: number;
      } = {
        from_date: dateRangeObj.from_date,
        to_date: dateRangeObj.to_date
      };

      // Add service_id if service filter is selected
      if (service && service !== '') {
        const serviceId = getServiceIdFromKey(service, services);
        if (serviceId) {
          requestBody.service_id = serviceId;
        }
      }

      // Call API
      const response = await apiClient.post<ApiUsageHistoryResponse>('/usage-history', requestBody);

      // Handle different response formats
      let usageData: ApiUsageHistoryRecord[] = [];
      if (response.data?.success === true && Array.isArray(response.data.data)) {
        // Primary format: { success: true, data: [...] }
        usageData = response.data.data;
      } else if (Array.isArray(response.data?.data)) {
        // Format: { data: [...] }
        usageData = response.data.data;
      } else if (Array.isArray(response.data)) {
        // Direct array response
        usageData = response.data;
      } else if (Array.isArray(response.data?.usage_history)) {
        usageData = response.data.usage_history;
      } else if (Array.isArray(response.data?.records)) {
        usageData = response.data.records;
      }

      // Set total records
      if (response.data?.total !== undefined) {
        setTotalRecords(response.data.total);
      } else {
        setTotalRecords(usageData.length);
      }

      // Transform API data to UI format
      const transformedRecords: UsageRecord[] = usageData.map((apiRecord, index) => {
        const childName = apiRecord.child_name || 'N/A';
        // API returns 'service' field directly (e.g., "pick up")
        const serviceName = apiRecord.service || apiRecord.service_name || 'N/A';
        // API returns 'date' field in YYYY-MM-DD format
        const usageDate = apiRecord.date || '';
        const grade = apiRecord.grade || apiRecord.class || 'N/A';
        
        // Determine status - API returns "Used" as string or is_checked as boolean
        let status: 'used' | 'not-used' = 'not-used';
        if (apiRecord.status !== undefined) {
          if (typeof apiRecord.status === 'boolean') {
            status = apiRecord.status ? 'used' : 'not-used';
          } else if (typeof apiRecord.status === 'number') {
            status = apiRecord.status === 1 ? 'used' : 'not-used';
          } else if (typeof apiRecord.status === 'string') {
            // Handle "Used" (capitalized) or "used" (lowercase)
            const statusLower = apiRecord.status.toLowerCase();
            status = (statusLower === 'used' || statusLower === '1') ? 'used' : 'not-used';
          }
        } else if (apiRecord.is_checked !== undefined) {
          // API also has is_checked field
          status = (apiRecord.is_checked === true || apiRecord.is_checked === 1) ? 'used' : 'not-used';
        } else if (apiRecord.is_used !== undefined) {
          status = (apiRecord.is_used === true || apiRecord.is_used === 1) ? 'used' : 'not-used';
        } else if (apiRecord.used !== undefined) {
          status = (apiRecord.used === true || apiRecord.used === 1) ? 'used' : 'not-used';
        }

        return {
          date: formatDisplayDate(usageDate),
          childName: childName,
          childInitials: generateInitials(childName),
          grade: grade,
          service: serviceName,
          serviceColor: getServiceColor(serviceName),
          status: status,
          avatarColor: getColorByIndex(index)
        };
      });

      setRecords(transformedRecords);
    } catch (err: any) {
      console.error('Error fetching usage history:', err);
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load usage history. Please try again.');
      }
      setRecords([]);
      setTotalRecords(0);
    } finally {
      setIsLoading(false);
    }
  }, [dateRange, service, getServiceIdFromKey]);

  // Fetch data on mount and when filters change
  useEffect(() => {
    fetchUsageHistory();
  }, [fetchUsageHistory]);

  // Filter records by search query
  const filteredRecords = useMemo(() => {
    if (!searchQuery.trim()) {
      return records;
    }
    const query = searchQuery.toLowerCase();
    return records.filter(record => 
      record.childName.toLowerCase().includes(query) ||
      record.grade.toLowerCase().includes(query) ||
      record.service.toLowerCase().includes(query)
    );
  }, [records, searchQuery]);

  // Calculate pagination info
  const currentPage = 1; // For now, we'll show all records. Can be extended for pagination
  const startRecord = filteredRecords.length > 0 ? 1 : 0;
  const endRecord = filteredRecords.length;
  const displayTotal = totalRecords > 0 ? totalRecords : filteredRecords.length;

  const getAvatarColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
      purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
      cyan: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400',
      indigo: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
      teal: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400',
      pink: 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  const getServiceBadgeClasses = (color: string) => {
    const colors = {
      indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 bg-indigo-500',
      orange: 'bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 bg-orange-500',
      rose: 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300 bg-rose-500',
      emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 bg-emerald-500'
    };
    return colors[color as keyof typeof colors] || colors.indigo;
  };

  return (
    <>
      <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-slate-50 dark:bg-slate-800 border-b border-[#e2e8f0] dark:border-[#334155] text-xs text-slate-500 uppercase tracking-wider sticky top-0 z-10" style={{ fontWeight: 600 }}>
          <div className="col-span-2">Date</div>
          <div className="col-span-4">Child Name</div>
          <div className="col-span-3">Service</div>
          <div className="col-span-2 text-center">Status</div>
          <div className="col-span-1 text-right">Action</div>
        </div>
        
        {/* Table Body */}
        <div className="overflow-y-auto flex-1 divide-y divide-[#e2e8f0] dark:divide-[#334155]">
          {isLoading ? (
            <div className="p-12 flex flex-col items-center justify-center">
              <span className="material-symbols-outlined text-[48px] text-slate-400 animate-spin mb-3">sync</span>
              <p className="text-sm text-slate-500 dark:text-slate-400">Loading usage history...</p>
            </div>
          ) : error ? (
            <div className="p-12 text-center">
              <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 text-[48px] mb-3 block">
                error_outline
              </span>
              <p className="text-slate-500 dark:text-slate-400 text-sm">{error}</p>
              <button
                onClick={() => fetchUsageHistory()}
                className="mt-4 px-4 py-2 bg-[#137fec] hover:bg-[#0f6bd0] text-white rounded-lg text-sm transition-colors"
                style={{ fontWeight: 500 }}
              >
                Retry
              </button>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-12 text-center">
              <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 text-[48px] mb-3 block">
                history
              </span>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                No usage records found for the selected filters.
              </p>
            </div>
          ) : (
            filteredRecords.map((record, index) => (
            <div 
              key={index}
              className="grid grid-cols-12 gap-4 px-6 py-3 items-center hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group"
            >
              {/* Date */}
              <div className="col-span-2 text-sm text-slate-600 dark:text-slate-400">
                {record.date}
              </div>
              
              {/* Child Name */}
              <div className="col-span-4 flex items-center gap-3">
                <div className={`h-8 w-8 rounded-full ${getAvatarColorClasses(record.avatarColor)} flex items-center justify-center text-xs`} style={{ fontWeight: 700 }}>
                  {record.childInitials}
                </div>
                <div>
                  <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                    {record.childName}
                  </p>
                  <p className="text-xs text-slate-500">{record.grade}</p>
                </div>
              </div>
              
              {/* Service */}
              <div className="col-span-3">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs ${getServiceBadgeClasses(record.serviceColor)}`} style={{ fontWeight: 500 }}>
                  <span className={`h-1.5 w-1.5 rounded-full ${record.serviceColor === 'indigo' ? 'bg-indigo-500' : record.serviceColor === 'orange' ? 'bg-orange-500' : record.serviceColor === 'rose' ? 'bg-rose-500' : 'bg-emerald-500'}`}></span>
                  {record.service}
                </span>
              </div>
              
              {/* Status */}
              <div className="col-span-2 flex justify-center">
                {record.status === 'used' ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800" style={{ fontWeight: 500 }}>
                    Used
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700" style={{ fontWeight: 500 }}>
                    Not Used
                  </span>
                )}
              </div>
              
              {/* Action */}
              <div className="col-span-1 flex justify-end">
                <button className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                  <span className="material-symbols-outlined text-[18px]">more_vert</span>
                </button>
              </div>
            </div>
            ))
          )}
        </div>
        
        {/* Footer */}
        <div className="p-4 border-t border-[#e2e8f0] dark:border-[#334155] bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 flex justify-between items-center">
          <span>
            {filteredRecords.length > 0 
              ? `Showing ${startRecord}-${endRecord} of ${displayTotal} record${displayTotal !== 1 ? 's' : ''}`
              : 'No records to display'
            }
          </span>
          <div className="flex gap-1">
            <button className="px-2 py-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50" disabled>
              Prev
            </button>
            <button className="px-2 py-1 rounded bg-white dark:bg-slate-700 shadow-sm text-[#137fec]" style={{ fontWeight: 500 }}>
              1
            </button>
            <button className="px-2 py-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">2</button>
            <button className="px-2 py-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">3</button>
            <span className="px-2 py-1">...</span>
            <button className="px-2 py-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">Next</button>
          </div>
        </div>
      </div>
      
      {/* Note */}
      <div className="mt-4 text-center">
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Records are automatically archived after 1 year. 
          <a className="text-[#137fec] hover:underline ml-1" href="#">View Archive</a>
        </p>
      </div>
    </>
  );
}
