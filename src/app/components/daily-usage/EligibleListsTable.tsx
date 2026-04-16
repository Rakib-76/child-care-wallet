import React, { useState, useEffect, useCallback, useMemo } from 'react';
import apiClient from '../../utils/api';

interface EligibleListsTableProps {
  activeService: string; // Service ID as string
  searchQuery: string;
}

interface ApiSubService {
  id?: string | number;
  name: string;
  [key: string]: any;
}

interface ServiceChildResponse {
  child_id: string | number;
  child_name: string;
  grade?: string;
  class?: string;
  parent_name?: string;
  guardian_name?: string;
  remaining_days?: string | number;
  days_remaining?: string | number;
  balance?: string | number;
  student_id?: string;
  sub_service_id?: string | number | null;
  sub_service_name?: string | null;
  [key: string]: any;
}

interface ApiServiceChildrenResponse {
  success?: boolean;
  children?: ServiceChildResponse[];
  sub_services?: ApiSubService[];
  total_children?: number;
  message?: string;
  [key: string]: any;
}

interface Child {
  id: string;
  name: string;
  initials: string;
  grade: string;
  parent: string;
  balanceDays: number;
  status: 'eligible' | 'low-balance';
  avatarColor: string;
}

// Helper function to generate initials
const generateInitials = (name: string): string => {
  if (!name) return 'NA';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

// Helper function to parse days remaining
const parseDaysRemaining = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'string' ? parseInt(value, 10) : value;
  return isNaN(parsed) ? null : parsed;
};

// Helper function to get color by index
const getColorByIndex = (index: number): string => {
  const colors = ['indigo', 'orange', 'blue', 'pink', 'purple', 'green', 'red', 'yellow'];
  return colors[index % colors.length];
};

export function EligibleListsTable({ activeService, searchQuery }: EligibleListsTableProps) {
  const [selectedAll, setSelectedAll] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [subServices, setSubServices] = useState<ApiSubService[]>([]);
  const [selectedSubServiceId, setSelectedSubServiceId] = useState<number | null>(null);
  const [serviceName, setServiceName] = useState<string>('');

  // Get service ID from activeService (which is the service ID as string)
  const getServiceId = useCallback((): number | null => {
    if (!activeService) return null;
    const serviceId = parseInt(activeService, 10);
    return isNaN(serviceId) ? null : serviceId;
  }, [activeService]);

  // Fetch eligible children for the service
  const fetchEligibleChildren = useCallback(async () => {
    const serviceId = getServiceId();
    if (!serviceId) {
      setChildren([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Fetch children for this service (without sub_service_id to get sub-services list)
      const response = await apiClient.post<ApiServiceChildrenResponse>('/service/children', {
        service_id: serviceId
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Failed to fetch children');
      }

      // Extract sub-services from response
      const subServicesFromApi: ApiSubService[] = response.data.sub_services || [];
      setSubServices(subServicesFromApi);
      
      // Reset sub-service selection when service changes (but preserve if same service)
      if (selectedSubServiceId !== null && subServicesFromApi.length > 0) {
        // Keep current selection if sub-service still exists
        const subServiceExists = subServicesFromApi.some(sub => {
          const subId = typeof sub.id === 'string' ? parseInt(sub.id) : sub.id;
          return subId === selectedSubServiceId;
        });
        if (!subServiceExists) {
          setSelectedSubServiceId(null);
        }
      } else if (subServicesFromApi.length === 0) {
        setSelectedSubServiceId(null);
      }

      const childrenData: ServiceChildResponse[] = response.data.children || [];
      
      // If a specific sub-service is selected, fetch children for that sub-service
      let finalChildrenData = childrenData;
      if (selectedSubServiceId !== null && selectedSubServiceId !== -1) {
        const subResponse = await apiClient.post<ApiServiceChildrenResponse>('/service/children', {
          service_id: serviceId,
          sub_service_id: selectedSubServiceId
        });
        if (subResponse.data?.success) {
          finalChildrenData = subResponse.data.children || [];
        }
      } else if (selectedSubServiceId === -1) {
        // "Main Service" selected - use main service children (already fetched)
        finalChildrenData = childrenData;
      } else if (selectedSubServiceId === null && subServicesFromApi.length > 0) {
        // "All" selected - combine main service + all sub-services
        const allChildrenMap = new Map<string, ServiceChildResponse>();
        
        // Add main service children
        childrenData.forEach(child => {
          const key = `${child.child_id}-${child.sub_service_id || 'main'}`;
          allChildrenMap.set(key, child);
        });
        
        // Fetch and add children from each sub-service
        const subServicePromises = subServicesFromApi.map(async (subService) => {
          const subServiceIdNum = typeof subService.id === 'string' ? parseInt(subService.id) : subService.id;
          if (subServiceIdNum === undefined || isNaN(subServiceIdNum)) return [];
          
          try {
            const subResponse = await apiClient.post<ApiServiceChildrenResponse>('/service/children', {
              service_id: serviceId,
              sub_service_id: subServiceIdNum
            });
            return subResponse.data?.success ? (subResponse.data.children || []) : [];
          } catch (err) {
            console.error(`Error fetching children for sub-service ${subServiceIdNum}:`, err);
            return [];
          }
        });
        
        const subServiceResults = await Promise.all(subServicePromises);
        subServiceResults.flat().forEach(child => {
          const key = `${child.child_id}-${child.sub_service_id || 'main'}`;
          if (!allChildrenMap.has(key)) {
            allChildrenMap.set(key, child);
          }
        });
        
        finalChildrenData = Array.from(allChildrenMap.values());
      }

      // Transform API response to Child format
      // Filter out children with 0 balance (ineligible)
      const transformedChildren: Child[] = finalChildrenData
        .map((childData, index) => {
          const daysRemaining = parseDaysRemaining(
            childData.remaining_days || childData.days_remaining || childData.balance
          );
          
          // Only include children with balance > 0 (eligible)
          if (daysRemaining === null || daysRemaining === 0) {
            return null;
          }

          const parentName = childData.parent_name || childData.guardian_name || 'N/A';
          const status: 'eligible' | 'low-balance' = daysRemaining < 5 ? 'low-balance' : 'eligible';

          return {
            id: childData.student_id || `#ST-${childData.child_id}`,
            name: childData.child_name || 'N/A',
            initials: generateInitials(childData.child_name || 'NA'),
            grade: childData.grade || childData.class || 'N/A',
            parent: parentName,
            balanceDays: daysRemaining,
            status: status,
            avatarColor: getColorByIndex(index)
          };
        })
        .filter((child): child is Child => child !== null);

      setChildren(transformedChildren);
      setCurrentPage(1); // Reset to first page
    } catch (err: any) {
      console.error('Error fetching eligible children:', err);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load eligible children. Please try again.');
      }
      
      setChildren([]);
    } finally {
      setIsLoading(false);
    }
  }, [getServiceId, selectedSubServiceId]);

  // Fetch service name when activeService changes
  useEffect(() => {
    const fetchServiceName = async () => {
      const serviceId = getServiceId();
      if (!serviceId) {
        setServiceName('');
        return;
      }

      try {
        const response = await apiClient.post<ApiServiceChildrenResponse>('/service/children', {
          service_id: serviceId
        });
        // Service name might be in response, or we can get it from services list
        // For now, we'll use a placeholder - could be enhanced to fetch from services list
        setServiceName('Service'); // Will be updated if available in response
      } catch (err) {
        console.error('Error fetching service name:', err);
        setServiceName('Service');
      }
    };

    fetchServiceName();
  }, [getServiceId]);

  // Fetch children when activeService or selectedSubServiceId changes
  useEffect(() => {
    fetchEligibleChildren();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeService, selectedSubServiceId]);
  
  // Reset sub-service selection when service changes
  useEffect(() => {
    setSelectedSubServiceId(null);
  }, [activeService]);
  
  const handleSubServiceSelect = (subServiceId: number | null) => {
    setSelectedSubServiceId(subServiceId);
    setCurrentPage(1);
  };

  // Filter children based on search query
  const filteredChildren = useMemo(() => {
    if (!searchQuery.trim()) {
      return children;
    }
    
    const query = searchQuery.toLowerCase();
    return children.filter(child => 
      child.name.toLowerCase().includes(query) ||
      child.id.toLowerCase().includes(query) ||
      child.grade.toLowerCase().includes(query) ||
      child.parent.toLowerCase().includes(query)
    );
  }, [children, searchQuery]);

  // Pagination
  const paginatedChildren = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredChildren.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredChildren, currentPage]);

  const totalPages = Math.ceil(filteredChildren.length / itemsPerPage);

  // Update selectedAll when children change
  useEffect(() => {
    if (paginatedChildren.length === 0) {
      setSelectedAll(false);
    } else {
      const allSelected = paginatedChildren.every(child => selectedIds.includes(child.id));
      setSelectedAll(allSelected);
    }
  }, [paginatedChildren, selectedIds]);

  const toggleSelectAll = () => {
    if (selectedAll) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedChildren.map(c => c.id));
    }
    setSelectedAll(!selectedAll);
  };

  const toggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(sid => sid !== id));
      setSelectedAll(false);
    } else {
      const newSelected = [...selectedIds, id];
      setSelectedIds(newSelected);
      if (newSelected.length === paginatedChildren.length) {
        setSelectedAll(true);
      }
    }
  };

  const getAvatarColorClasses = (color: string) => {
    const colors = {
      indigo: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
      orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
      blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
      pink: 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400',
      purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400'
    };
    return colors[color as keyof typeof colors] || colors.indigo;
  };

  const hasSubServices = subServices.length > 0;

  return (
    <>
      {/* Info Banner */}
      <div className="px-5 py-3 bg-blue-50/50 dark:bg-blue-900/10 border-b border-blue-100 dark:border-blue-900/20 flex items-center justify-between">
        <span className="text-xs text-blue-700 dark:text-blue-300 uppercase tracking-wide" style={{ fontWeight: 600 }}>
          {serviceName || 'Service'} Eligibility
        </span>
        <span className="text-xs text-slate-600 dark:text-slate-400" style={{ fontWeight: 500 }}>
          <strong className="text-slate-900 dark:text-white">{filteredChildren.length}</strong> children found with available balance
        </span>
      </div>
      
      {/* Sub-Services Section (similar to ChecklistTable) */}
      {hasSubServices && (
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30">
          <div className="flex items-center gap-2 mb-3">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {serviceName || 'Service'}
            </p>
            <span className="text-xs text-slate-500">
              {subServices.length} sub-service{subServices.length === 1 ? '' : 's'}
            </span>
          </div>

          {/* Sub-services list */}
          <div className="flex flex-wrap gap-2">
            {/* "All" option */}
            <button
              onClick={() => handleSubServiceSelect(null)}
              className={`px-3 py-1.5 rounded-lg border-2 text-xs font-medium transition-all ${
                selectedSubServiceId === null
                  ? 'border-[#137fec] bg-blue-50 dark:bg-blue-900/20 text-[#137fec]'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
              }`}
            >
              All
            </button>

            {/* Sub-services */}
            {subServices.map((subService) => {
              const subServiceId = typeof subService.id === 'string' ? parseInt(subService.id) : subService.id;
              if (subServiceId === undefined || isNaN(subServiceId)) return null;
              
              return (
                <button
                  key={subService.id}
                  onClick={() => handleSubServiceSelect(subServiceId)}
                  className={`px-3 py-1.5 rounded-lg border-2 text-xs font-medium transition-all ${
                    selectedSubServiceId === subServiceId
                      ? 'border-[#137fec] bg-blue-50 dark:bg-blue-900/20 text-[#137fec]'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {subService.name}
                </button>
              );
            })}

            {/* Show "Main Service" if there are children without sub-service */}
            <button
              onClick={() => handleSubServiceSelect(-1)}
              className={`px-3 py-1.5 rounded-lg border-2 text-xs font-medium transition-all ${
                selectedSubServiceId === -1
                  ? 'border-[#137fec] bg-blue-50 dark:bg-blue-900/20 text-[#137fec]'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
              }`}
            >
              Main Service
            </button>
          </div>
        </div>
      )}
      
      {/* Table */}
      <div className="flex-1 overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-700 text-slate-500 uppercase text-xs" style={{ fontWeight: 600 }}>
            <tr>
              <th className="px-5 py-4 w-12">
                <input 
                  className="rounded border-slate-300 text-[#137fec] focus:ring-[#137fec] h-4 w-4" 
                  type="checkbox"
                  checked={selectedAll}
                  onChange={toggleSelectAll}
                />
              </th>
              <th className="px-5 py-4">Child Name</th>
              <th className="px-5 py-4">Grade / Group</th>
              <th className="px-5 py-4">Parent / Guardian</th>
              <th className="px-5 py-4 text-center">Balance Days</th>
              <th className="px-5 py-4">Eligibility Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <span className="material-symbols-outlined text-slate-300 dark:text-slate-700 text-[32px] animate-spin">sync</span>
                    <p className="text-sm text-slate-500">Loading eligible children...</p>
                  </div>
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <span className="material-symbols-outlined text-red-400 text-[32px]">error</span>
                    <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                    <button
                      onClick={fetchEligibleChildren}
                      className="px-3 py-1.5 text-sm bg-[#137fec] text-white rounded-lg hover:bg-[#0f6bd0] transition-colors"
                    >
                      Retry
                    </button>
                  </div>
                </td>
              </tr>
            ) : paginatedChildren.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <span className="material-symbols-outlined text-slate-300 dark:text-slate-700 text-[32px]">inbox</span>
                    <p className="text-sm text-slate-500">No eligible children found for this service.</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedChildren.map((child) => (
                <tr 
                  key={child.id}
                  className="transition-colors hover:bg-[#f8fafc] dark:hover:bg-[#1e293b]"
                >
                  <td className="px-5 py-3">
                    <input 
                      className="rounded border-slate-300 text-[#137fec] focus:ring-[#137fec] h-4 w-4" 
                      type="checkbox"
                      checked={selectedIds.includes(child.id)}
                      onChange={() => toggleSelect(child.id)}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`h-8 w-8 rounded-full ${getAvatarColorClasses(child.avatarColor)} flex items-center justify-center text-xs`} style={{ fontWeight: 700 }}>
                        {child.initials}
                      </div>
                      <div>
                        <p className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{child.name}</p>
                        <p className="text-[11px] text-slate-500">ID: {child.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{child.grade}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{child.parent}</td>
                  <td className="px-5 py-3 text-center">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md border ${
                      child.status === 'low-balance'
                        ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-800'
                        : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800'
                    }`} style={{ fontWeight: 700 }}>
                      {child.balanceDays} {child.balanceDays === 1 ? 'Day' : 'Days'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    {child.status === 'eligible' ? (
                      <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-xs" style={{ fontWeight: 600 }}>
                        <span className="material-symbols-outlined text-[16px]">check_circle</span>
                        ELIGIBLE
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs" style={{ fontWeight: 600 }}>
                        <span className="material-symbols-outlined text-[16px]">warning</span>
                        LOW BALANCE
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* Footer */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {filteredChildren.length === 0 ? (
            'No eligible children found'
          ) : (
            <>
              Showing {(currentPage - 1) * itemsPerPage + 1}-{Math.min(currentPage * itemsPerPage, filteredChildren.length)} of{' '}
              <strong>{filteredChildren.length}</strong> eligible children
            </>
          )}
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 text-sm border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage >= totalPages}
            className="px-3 py-1 text-sm border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    </>
  );
}
