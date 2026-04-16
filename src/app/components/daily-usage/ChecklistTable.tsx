import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../utils/api';
import { fetchServicesList } from '../../services/servicesApi';
import type { ApiService, ApiSubService } from '../../services/servicesApi';

interface ChecklistTableProps {
  activeService: string;
  searchQuery: string;
}

interface Student {
  id: string;
  name: string;
  initials: string;
  grade: string;
  balance: number;
  balanceLabel: string;
  isLowBalance: boolean;
  isChecked: boolean;
  isDisabled: boolean;
  color: string;
  child_id: number;
  service_id: number;
  sub_service_id: number | null;
}

interface ServiceWithSubServices extends ApiService {
  subServices?: ApiSubService[];
  isLoadingSubServices?: boolean;
}

// API Response Interfaces
interface ServiceChildResponse {
  child_id: string;
  child_name: string;
  student_id?: string;
  grade?: string;
  class?: string;
  remaining_days?: string | number;
  days_remaining?: string | number;
  balance?: string | number;
  sub_service_id?: string | number | null;
  sub_service_name?: string | null;
  [key: string]: any;
}

interface ApiServiceChildrenResponse {
  success?: boolean;
  data?: ServiceChildResponse[];
  children?: ServiceChildResponse[];
  message?: string;
}

export function ChecklistTable({ activeService, searchQuery }: ChecklistTableProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [servicesList, setServicesList] = useState<ServiceWithSubServices[]>([]);
  const [currentService, setCurrentService] = useState<ServiceWithSubServices | null>(null);
  const [selectedSubServiceId, setSelectedSubServiceId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;

  // Generate initials from name
  const generateInitials = (name: string): string => {
    const words = name.trim().split(' ');
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Get color based on index
  const getColorByIndex = (index: number): string => {
    const colors = ['blue', 'orange', 'purple', 'indigo', 'pink', 'cyan', 'teal'];
    return colors[index % colors.length];
  };

  // Parse days remaining
  const parseDaysRemaining = (value: string | number | null | undefined): number | null => {
    if (value === null || value === undefined) {
      return null;
    }
    const parsed = typeof value === 'string' ? parseInt(value, 10) : value;
    return isNaN(parsed) ? null : parsed;
  };

  // Map service key to service ID
  const getServiceIdFromName = (serviceKey: string, services: any[]): number | null => {
    const key = serviceKey.toLowerCase();
    const service = services.find(s => {
      const sName = (s.name || '').toLowerCase();
      if (key === 'lunch' || key === 'lunch-service') {
        return sName.includes('lunch') || sName.includes('meal') || sName.includes('food');
      } else if (key === 'bus') {
        return sName.includes('bus') || sName.includes('transport');
      } else if (key === 'aftercare') {
        return sName.includes('aftercare') || sName.includes('after') || sName.includes('care');
      } else if (key === 'enrichment') {
        return sName.includes('enrichment') || sName.includes('art') || sName.includes('music');
      }
      return sName.includes(key);
    });
    
    if (service) {
      const id = typeof service.id === 'string' ? parseInt(service.id, 10) : service.id;
      return isNaN(id) ? null : id;
    }
    return null;
  };

  // Fetch sub-services for a service (now fetched from /service/children API)
  const updateSubServicesFromResponse = useCallback((serviceId: number, subServices: ApiSubService[]) => {
    setServicesList(prev => prev.map(service => {
      const id = typeof service.id === 'string' ? parseInt(service.id) : service.id;
      if (id === serviceId) {
        return { ...service, subServices, isLoadingSubServices: false };
      }
      return service;
    }));

    // Update current service
    setCurrentService(prev => {
      if (prev) {
        const id = typeof prev.id === 'string' ? parseInt(prev.id) : prev.id;
        if (id === serviceId) {
          return { ...prev, subServices, isLoadingSubServices: false };
        }
      }
      return prev;
    });
  }, []);

  // Fetch students for the selected service/sub-service using new API
  const fetchStudentsForService = useCallback(async (serviceKey: string, subServiceId: number | null = null) => {
    if (!serviceKey) {
      setStudents([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Fetch services list to get service ID
      const services = await fetchServicesList();
      setServicesList(services);
      
      const serviceId = getServiceIdFromName(serviceKey, services);
      if (!serviceId) {
        setError(`Service not found: ${serviceKey}. Please try selecting a different service.`);
        setStudents([]);
        setIsLoading(false);
        return;
      }

      // Find and set current service
      const foundService = services.find(s => {
        const id = typeof s.id === 'string' ? parseInt(s.id) : s.id;
        return id === serviceId;
      });
      
      if (foundService) {
        const serviceWithSub: ServiceWithSubServices = {
          ...foundService,
          subServices: [],
          isLoadingSubServices: true
        };
        setCurrentService(serviceWithSub);
      }

      let transformedStudents: Student[] = [];
      let subServicesFromApi: ApiSubService[] = [];

      // Handle "All" case: fetch main service children + all sub-service children
      if (subServiceId === null || subServiceId === undefined) {
        // Fetch main service children (without sub_service_id) to get sub-services list
        const mainResponse = await apiClient.post('/service/children', { service_id: serviceId });
        
        if (!mainResponse.data?.success) {
          throw new Error(mainResponse.data?.message || 'Failed to fetch children');
        }

        subServicesFromApi = mainResponse.data.sub_services || [];
        
        // Transform main service children
        const mainChildrenData: ServiceChildResponse[] = mainResponse.data.children || [];
        const mainStudents = mainChildrenData.map((childData, index) => {
          const daysRemaining = parseDaysRemaining(childData.remaining_days || childData.days_remaining || childData.balance);
          const balance = daysRemaining ?? 0;
          const isLowBalance = balance !== null && balance > 0 && balance < 5;
          const balanceLabel = balance === null || balance === undefined
            ? 'N/A'
            : balance === 0 ? '0 Days' : balance === 1 ? '1 Day Left' : `${balance} Days`;
          
          return {
            id: childData.student_id || `#${childData.child_id}`,
            name: childData.child_name || 'N/A',
            initials: generateInitials(childData.child_name || 'NA'),
            grade: childData.grade || childData.class || 'N/A',
            balance: balance,
            balanceLabel: balanceLabel,
            isLowBalance: isLowBalance,
            isChecked: false,
            isDisabled: false,
            color: getColorByIndex(index),
            child_id: parseInt(childData.child_id || '0', 10),
            service_id: serviceId,
            sub_service_id: null // Main service children don't have sub-service
          };
        });

        // Use a Set to track unique children by child_id + sub_service_id combination
        const uniqueStudentsMap = new Map<string, Student>();
        
        // Add main service children
        mainStudents.forEach(student => {
          const key = `${student.child_id}-${student.sub_service_id}`;
          uniqueStudentsMap.set(key, student);
        });

        // Fetch children for each sub-service and combine (avoiding duplicates)
        if (subServicesFromApi.length > 0) {
          const subServicePromises = subServicesFromApi.map(async (subService) => {
            const subServiceIdNum = typeof subService.id === 'string' ? parseInt(subService.id) : subService.id;
            try {
              const subResponse = await apiClient.post('/service/children', {
                service_id: serviceId,
                sub_service_id: subServiceIdNum
              });
              
              if (subResponse.data?.success && subResponse.data.children) {
                return subResponse.data.children.map((childData: ServiceChildResponse, index: number) => {
                  const daysRemaining = parseDaysRemaining(childData.remaining_days || childData.days_remaining || childData.balance);
                  const balance = daysRemaining ?? 0;
                  const isLowBalance = balance !== null && balance > 0 && balance < 5;
                  const balanceLabel = balance === null || balance === undefined
                    ? 'N/A'
                    : balance === 0 ? '0 Days' : balance === 1 ? '1 Day Left' : `${balance} Days`;
                  
                  return {
                    id: childData.student_id || `#${childData.child_id}`,
                    name: childData.child_name || 'N/A',
                    initials: generateInitials(childData.child_name || 'NA'),
                    grade: childData.grade || childData.class || 'N/A',
                    balance: balance,
                    balanceLabel: balanceLabel,
                    isLowBalance: isLowBalance,
                    isChecked: false,
                    isDisabled: false,
                    color: getColorByIndex(uniqueStudentsMap.size + index),
                    child_id: parseInt(childData.child_id || '0', 10),
                    service_id: serviceId,
                    sub_service_id: subServiceIdNum
                  };
                });
              }
              return [];
            } catch (err) {
              console.error(`Error fetching children for sub-service ${subServiceIdNum}:`, err);
              return [];
            }
          });

          const subServiceResults = await Promise.all(subServicePromises);
          const allSubServiceStudents = subServiceResults.flat();
          
          // Add sub-service children, avoiding duplicates
          allSubServiceStudents.forEach(student => {
            const key = `${student.child_id}-${student.sub_service_id}`;
            // Only add if not already present (prevents duplicates)
            if (!uniqueStudentsMap.has(key)) {
              uniqueStudentsMap.set(key, student);
            }
          });
        }

        // Convert Map to array - this ensures no duplicates
        transformedStudents = Array.from(uniqueStudentsMap.values());
      } else {
        // Handle specific sub-service or main service (-1)
        const requestBody: any = {
          service_id: serviceId
        };

        // Add sub_service_id only if a specific sub-service is selected (not -1 for "Main Service")
        if (subServiceId !== -1) {
          requestBody.sub_service_id = subServiceId;
        }

        // Fetch children using new API endpoint
        const response = await apiClient.post('/service/children', requestBody);

        // Handle response format
        if (!response.data?.success) {
          throw new Error(response.data?.message || 'Failed to fetch children');
        }

        // Extract sub-services from response
        subServicesFromApi = response.data.sub_services || [];
        
        // Extract children from response
        const childrenData: ServiceChildResponse[] = response.data.children || [];

        // Transform to Student format
        transformedStudents = childrenData.map((childData, index) => {
          const daysRemaining = parseDaysRemaining(childData.remaining_days || childData.days_remaining || childData.balance);
          const balance = daysRemaining ?? 0;
          const isLowBalance = balance !== null && balance > 0 && balance < 5;
          
          const balanceLabel = balance === null || balance === undefined
            ? 'N/A'
            : balance === 0
              ? '0 Days'
              : balance === 1
                ? '1 Day Left'
                : `${balance} Days`;

          const childId = parseInt(childData.child_id || '0', 10);
          
          // Determine sub_service_id: if we requested a specific sub-service, use it
          // Otherwise (subServiceId === -1 for "Main Service"), children don't have sub-service
          const subServiceIdForStudent = (subServiceId !== null && subServiceId !== undefined && subServiceId !== -1) 
            ? subServiceId 
            : null;

          return {
            id: childData.student_id || `#${childData.child_id}`,
            name: childData.child_name || 'N/A',
            initials: generateInitials(childData.child_name || 'NA'),
            grade: childData.grade || childData.class || 'N/A',
            balance: balance,
            balanceLabel: balanceLabel,
            isLowBalance: isLowBalance,
            isChecked: false,
            isDisabled: false,
            color: getColorByIndex(index),
            child_id: childId,
            service_id: serviceId,
            sub_service_id: subServiceIdForStudent
          };
        });
      }

      // Update sub-services list
      if (foundService && subServicesFromApi.length > 0) {
        updateSubServicesFromResponse(serviceId, subServicesFromApi);
      } else if (foundService) {
        updateSubServicesFromResponse(serviceId, []);
      }

      setAllStudents(transformedStudents);
    } catch (err: any) {
      console.error('Error fetching students for service:', err);
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load students. Please try again.');
      }
      setAllStudents([]);
      setStudents([]);
      
      // Reset sub-services on error
      if (currentService) {
        const serviceId = typeof currentService.id === 'string' ? parseInt(currentService.id) : currentService.id;
        updateSubServicesFromResponse(serviceId, []);
      }
    } finally {
      setIsLoading(false);
    }
  }, [updateSubServicesFromResponse]);

  // Fetch students when activeService changes
  useEffect(() => {
    setSelectedSubServiceId(null); // Reset sub-service selection
    fetchStudentsForService(activeService, null);
    setCurrentPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeService]); // Only depend on activeService to prevent infinite loops

  // Update current service when servicesList updates (only update sub-services)
  useEffect(() => {
    if (currentService && activeService && servicesList.length > 0) {
      const serviceId = typeof currentService.id === 'string' ? parseInt(currentService.id) : currentService.id;
      const updatedService = servicesList.find(s => {
        const id = typeof s.id === 'string' ? parseInt(s.id) : s.id;
        return id === serviceId;
      });
      if (updatedService && updatedService.subServices) {
        // Only update if sub-services actually changed
        const currentSubServicesLength = currentService.subServices?.length || 0;
        const updatedSubServicesLength = updatedService.subServices?.length || 0;
        if (currentSubServicesLength !== updatedSubServicesLength || 
            currentService.isLoadingSubServices !== updatedService.isLoadingSubServices) {
          setCurrentService(updatedService);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servicesList.length]); // Only depend on length to prevent infinite loops

  // Apply search filter
  useEffect(() => {
    if (!searchQuery) {
      setStudents(allStudents);
      setCurrentPage(1);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filteredStudents = allStudents.filter(student => 
      student.name.toLowerCase().includes(query) ||
      student.id.toLowerCase().includes(query) ||
      student.grade.toLowerCase().includes(query)
    );

    setStudents(filteredStudents);
    setCurrentPage(1);
  }, [searchQuery, allStudents]);

  // Handle sub-service selection
  const handleSubServiceSelect = (subServiceId: number | null) => {
    setSelectedSubServiceId(subServiceId);
    // Fetch students with the selected sub-service filter
    fetchStudentsForService(activeService, subServiceId);
    setCurrentPage(1);
  };

  // Toggle student checkbox
  const toggleStudent = async (student: Student) => {
    if (student.isDisabled) {
      return;
    }

    const newCheckedState = !student.isChecked;

    // Optimistically update UI
    setAllStudents(prev => prev.map(s => 
      s.child_id === student.child_id && s.sub_service_id === student.sub_service_id
        ? { ...s, isChecked: newCheckedState }
        : s
    ));
    setStudents(prev => prev.map(s => 
      s.child_id === student.child_id && s.sub_service_id === student.sub_service_id
        ? { ...s, isChecked: newCheckedState }
        : s
    ));

    try {
      const today = new Date();
      const checklistDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      const requestBody: any = {
        child_id: student.child_id,
        service_id: student.service_id,
        checklist_date: checklistDate,
        is_checked: newCheckedState
      };

      if (student.sub_service_id !== null && student.sub_service_id !== undefined) {
        requestBody.sub_service_id = student.sub_service_id;
      }

      const response = await apiClient.post('/admin/today-checklist/toggle', requestBody);

      if (response.data.success === true) {
        // Success - disable checkbox
        setAllStudents(prev => prev.map(s => 
          s.child_id === student.child_id && s.sub_service_id === student.sub_service_id
            ? { ...s, isChecked: newCheckedState, isDisabled: true }
            : s
        ));
        setStudents(prev => prev.map(s => 
          s.child_id === student.child_id && s.sub_service_id === student.sub_service_id
            ? { ...s, isChecked: newCheckedState, isDisabled: true }
            : s
        ));
      } else {
        throw new Error(response.data.message || 'Failed to update checklist');
      }
    } catch (err: any) {
      console.error('Error toggling checklist:', err);
      // Revert optimistic update
      setAllStudents(prev => prev.map(s => 
        s.child_id === student.child_id && s.sub_service_id === student.sub_service_id
          ? { ...s, isChecked: !newCheckedState }
          : s
      ));
      setStudents(prev => prev.map(s => 
        s.child_id === student.child_id && s.sub_service_id === student.sub_service_id
          ? { ...s, isChecked: !newCheckedState }
          : s
      ));
      const errorMessage = err.response?.data?.message || err.message || 'Failed to update checklist. Please try again.';
      setError(errorMessage);
      setTimeout(() => setError(null), 5000);
    }
  };

  // Calculate pagination
  const totalPages = Math.ceil(students.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedStudents = students.slice(startIndex, endIndex);
  const startItem = students.length > 0 ? startIndex + 1 : 0;
  const endItem = Math.min(endIndex, students.length);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
      orange: 'bg-orange-200 dark:bg-orange-800 text-orange-800 dark:text-orange-200',
      purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
      indigo: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
      pink: 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400',
      cyan: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400',
      teal: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  const checkedCount = students.filter(s => s.isChecked).length;
  const hasSubServices = currentService && (currentService.hasSubServices || currentService.has_sub_services || (currentService.subServices && currentService.subServices.length > 0));
  
  // Store counts for sub-services
  const [subServiceCounts, setSubServiceCounts] = useState<Record<number, number>>({});
  const [allStudentsCount, setAllStudentsCount] = useState<number>(0);
  const [mainServiceCount, setMainServiceCount] = useState<number>(0);
  
  // Fetch counts when service changes or sub-services are loaded
  useEffect(() => {
    if (activeService && currentService && currentService.subServices && currentService.subServices.length > 0 && !currentService.isLoadingSubServices) {
      let isMounted = true;
      
      const fetchCounts = async () => {
        try {
          const services = await fetchServicesList();
          const serviceId = getServiceIdFromName(activeService, services);
          if (!serviceId || !isMounted) return;

          // Fetch all students to get total count (main service children)
          const allResponse = await apiClient.post('/service/children', { service_id: serviceId });
          if (!isMounted) return;
          
          if (allResponse.data?.success) {
            const totalCount = allResponse.data.total_children || (allResponse.data.children?.length || 0);
            if (isMounted) {
              setAllStudentsCount(totalCount);
            }

            // Fetch count for each sub-service
            const counts: Record<number, number> = {};
            let totalSubServiceCount = 0;

            for (const subService of currentService.subServices || []) {
              if (!isMounted) break;
              
              const subServiceId = typeof subService.id === 'string' ? parseInt(subService.id) : subService.id;
              try {
                const subResponse = await apiClient.post('/service/children', { 
                  service_id: serviceId,
                  sub_service_id: subServiceId 
                });
                if (!isMounted) break;
                
                if (subResponse.data?.success) {
                  const count = subResponse.data.total_children || (subResponse.data.children?.length || 0);
                  counts[subServiceId] = count;
                  totalSubServiceCount += count;
                }
              } catch (err) {
                console.error(`Error fetching count for sub-service ${subServiceId}:`, err);
                if (isMounted) {
                  counts[subServiceId] = 0;
                }
              }
            }

            if (isMounted) {
              setSubServiceCounts(counts);
              // Main service count = total - sum of all sub-service counts
              setMainServiceCount(Math.max(0, totalCount - totalSubServiceCount));
            }
          }
        } catch (err) {
          if (isMounted) {
            console.error('Error fetching counts:', err);
          }
        }
      };
      
      fetchCounts();
      
      return () => {
        isMounted = false;
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeService, currentService?.subServices?.length]); // Only depend on length, not the array itself

  return (
    <>
      <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-900/30 flex items-start gap-3">
            <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
            <div className="flex-1">
              <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                {error}
              </p>
              <button
                onClick={() => fetchStudentsForService(activeService, selectedSubServiceId)}
                className="mt-2 text-xs text-red-600 dark:text-red-400 hover:underline"
              >
                Try again
              </button>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        )}

        {/* Info Bar */}
        <div className="p-3 border-b border-[#e2e8f0] dark:border-[#334155] bg-slate-50/50 dark:bg-slate-800/30 flex justify-between items-center text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500" style={{ fontWeight: 500 }}>Service Rate:</span>
            <span className="text-slate-800 dark:text-slate-200" style={{ fontWeight: 700 }}>$5.50 / day</span>
            <span className="w-px h-3 bg-slate-300 mx-2"></span>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-orange-100 border border-orange-300"></span>
              <span className="text-slate-500">Low Balance Warning (≤ 5 day)</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Total Checked: <b className="text-slate-700 dark:text-slate-200">{checkedCount}</b> / {students.length}</span>
          </div>
        </div>

        {/* Sub-Services Section (similar to AssignServicesModal pattern) */}
        {hasSubServices && currentService && (
          <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30">
            <div className="flex items-center gap-2 mb-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {currentService.name}
              </p>
              {currentService.isLoadingSubServices ? (
                <span className="material-symbols-outlined text-[16px] text-slate-400 animate-spin">sync</span>
              ) : currentService.subServices && currentService.subServices.length > 0 ? (
                <span className="text-xs text-slate-500">
                  {currentService.subServices.length} sub-service{currentService.subServices.length === 1 ? '' : 's'}
                </span>
              ) : null}
            </div>

            {/* Sub-services list */}
            {currentService.isLoadingSubServices ? (
              <div className="flex items-center gap-2 py-2 text-xs text-slate-500">
                <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                Loading sub-services...
              </div>
            ) : currentService.subServices && currentService.subServices.length > 0 ? (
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
                  All ({selectedSubServiceId === null ? allStudents.length : allStudentsCount})
                </button>

                {/* Sub-services */}
                {currentService.subServices.map((subService) => {
                  const subServiceId = typeof subService.id === 'string' ? parseInt(subService.id) : subService.id;
                  const count = selectedSubServiceId === subServiceId ? allStudents.length : (subServiceCounts[subServiceId] || 0);
                  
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
                      {subService.name} ({count})
                    </button>
                  );
                })}

                {/* Show "Main Service" if there are children without sub-service */}
                {mainServiceCount > 0 && (
                  <button
                    onClick={() => handleSubServiceSelect(-1)} // Use -1 as special value for "no sub-service"
                    className={`px-3 py-1.5 rounded-lg border-2 text-xs font-medium transition-all ${
                      selectedSubServiceId === -1
                        ? 'border-[#137fec] bg-blue-50 dark:bg-blue-900/20 text-[#137fec]'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Main Service ({selectedSubServiceId === -1 ? allStudents.length : mainServiceCount})
                  </button>
                )}
              </div>
            ) : null}
          </div>
        )}
        
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-slate-50 dark:bg-slate-800 border-b border-[#e2e8f0] dark:border-[#334155] text-xs text-slate-500 uppercase tracking-wider sticky top-0 z-10" style={{ fontWeight: 600 }}>
          <div className="col-span-5">Student Name</div>
          <div className="col-span-3">Class / Grade</div>
          <div className="col-span-2 text-right">Balance</div>
          <div className="col-span-2 text-center">Used Today</div>
        </div>
        
        {/* Loading State */}
        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center">
            <span className="material-symbols-outlined text-[48px] text-slate-400 animate-spin mb-3">sync</span>
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading students...</p>
          </div>
        ) : (
          <>
            {/* Table Body */}
            <div className="overflow-y-auto flex-1 divide-y divide-[#e2e8f0] dark:divide-[#334155]">
              {students.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <span className="material-symbols-outlined text-slate-300 dark:text-slate-700 text-[64px]">
                      checklist
                    </span>
                    <h3 className="text-lg text-slate-700 dark:text-slate-300" style={{ fontWeight: 600 }}>
                      No Students Found
                    </h3>
                    <p className="text-sm text-slate-500">
                      {error ? 'Failed to load data. Please try again.' : 'No students match your search criteria or have available balance for this service.'}
                    </p>
                  </div>
                </div>
              ) : (
                paginatedStudents.map((student, index) => (
                  <div 
                    key={`${student.id}-${student.child_id}-${student.sub_service_id || 'main'}-${index}`}
                    className={`grid grid-cols-12 gap-4 px-6 py-3 items-center transition-colors group ${
                      student.isLowBalance
                        ? student.balance === 1 && !student.isChecked
                          ? 'bg-orange-50/60 dark:bg-orange-900/10 hover:bg-orange-100/50 dark:hover:bg-orange-900/20 border-l-4 border-orange-400'
                          : 'bg-orange-50/40 dark:bg-orange-900/5 hover:bg-orange-100/30 dark:hover:bg-orange-900/10 border-l-4 border-orange-300'
                        : student.isChecked
                          ? 'bg-slate-50 dark:bg-slate-800/30 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    {/* Student Name */}
                    <div className={`col-span-5 flex items-center gap-3 ${student.isChecked ? 'opacity-75' : ''}`}>
                      <div className={`h-8 w-8 rounded-full ${getColorClasses(student.color)} flex items-center justify-center text-xs`} style={{ fontWeight: 700 }}>
                        {student.initials}
                      </div>
                      <div>
                        <p className={`text-sm text-slate-900 dark:text-white ${student.isLowBalance && !student.isChecked ? 'font-bold' : 'font-medium'}`}>
                          {student.name}
                        </p>
                        <p className={`text-xs ${
                          student.isLowBalance 
                            ? 'text-orange-700 dark:text-orange-400 font-medium'
                            : 'text-slate-500'
                        }`}>
                          {student.isLowBalance ? 'Low Balance Alert' : `ID: ${student.id}`}
                        </p>
                      </div>
                    </div>
                    
                    {/* Grade */}
                    <div className={`col-span-3 text-sm text-slate-600 dark:text-slate-400 ${student.isChecked ? 'opacity-75' : ''}`}>
                      {student.grade}
                    </div>
                    
                    {/* Balance */}
                    <div className={`col-span-2 text-right ${student.isChecked ? 'opacity-75' : ''}`}>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs border ${
                        student.isLowBalance
                          ? student.balance === 1 && !student.isChecked
                            ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 border-orange-200 dark:border-orange-800 font-bold animate-pulse'
                            : 'bg-orange-50 text-orange-600 dark:bg-orange-900/30 dark:text-orange-300 border-orange-200 dark:border-orange-800 font-bold'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800 font-medium'
                      }`}>
                        {student.balanceLabel}
                      </span>
                    </div>
                    
                    {/* Checkbox */}
                    <div className="col-span-2 flex justify-center">
                      <label className={`relative flex items-center justify-center cursor-pointer p-2 rounded-full transition-colors ${
                        student.isDisabled
                          ? 'cursor-not-allowed opacity-60'
                          : student.isLowBalance
                            ? 'hover:bg-orange-200/50 dark:hover:bg-orange-800/30'
                            : student.isChecked
                              ? 'hover:bg-slate-200 dark:hover:bg-slate-700'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}>
                        <input 
                          type="checkbox" 
                          checked={student.isChecked}
                          disabled={student.isDisabled}
                          onChange={() => toggleStudent(student)}
                          className="custom-checkbox h-5 w-5"
                          style={{
                            appearance: 'none',
                            backgroundColor: student.isChecked ? '#137fec' : '#fff',
                            margin: 0,
                            width: '1.25em',
                            height: '1.25em',
                            border: `1px solid ${student.isChecked ? '#137fec' : student.isLowBalance ? '#fdba74' : '#cbd5e1'}`,
                            borderRadius: '0.25em',
                            display: 'grid',
                            placeContent: 'center',
                            transition: 'all 0.2s ease-in-out',
                            cursor: student.isDisabled ? 'not-allowed' : 'pointer',
                            opacity: student.isDisabled ? 0.6 : 1
                          }}
                        />
                        {student.isChecked && (
                          <svg 
                            className="absolute pointer-events-none" 
                            width="12" 
                            height="12" 
                            viewBox="0 0 12 12" 
                            fill="none"
                          >
                            <path 
                              d="M10 3L4.5 8.5L2 6" 
                              stroke="white" 
                              strokeWidth="2" 
                              strokeLinecap="round" 
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </label>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
        
        {/* Footer */}
        {students.length > 0 && (
          <div className="p-4 border-t border-[#e2e8f0] dark:border-[#334155] bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 flex flex-col sm:flex-row justify-between items-center gap-3">
            <span>
              Showing {startItem}-{endItem} of {students.length} students
            </span>
            <div className="flex items-center bg-white dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden">
              {/* Previous Button */}
              <button 
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-2 border-r border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-slate-400 dark:text-slate-400"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
              
              {/* Page Numbers */}
              <div className="flex items-center">
                {(() => {
                  const pages: (number | string)[] = [];
                  
                  if (totalPages <= 7) {
                    for (let i = 1; i <= totalPages; i++) {
                      pages.push(i);
                    }
                  } else {
                    pages.push(1);
                    
                    if (currentPage <= 3) {
                      for (let i = 2; i <= 5; i++) {
                        pages.push(i);
                      }
                      pages.push('ellipsis');
                      pages.push(totalPages);
                    } else if (currentPage >= totalPages - 2) {
                      pages.push('ellipsis');
                      for (let i = totalPages - 4; i <= totalPages; i++) {
                        pages.push(i);
                      }
                    } else {
                      pages.push('ellipsis');
                      for (let i = currentPage - 1; i <= currentPage + 1; i++) {
                        pages.push(i);
                      }
                      pages.push('ellipsis');
                      pages.push(totalPages);
                    }
                  }
                  
                  return pages.map((page, index) => {
                    if (page === 'ellipsis') {
                      return (
                        <span 
                          key={`ellipsis-${index}`} 
                          className="px-3 py-2 border-r border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-400"
                        >
                          ...
                        </span>
                      );
                    }
                    
                    const pageNum = page as number;
                    const isActive = currentPage === pageNum;
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`px-3 py-2 border-r border-slate-200 dark:border-slate-600 transition-colors ${
                          isActive
                            ? 'bg-[#137fec] text-white hover:bg-[#0d6efd]'
                            : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600'
                        }`}
                        style={{ fontWeight: isActive ? 600 : 400 }}
                      >
                        {pageNum}
                      </button>
                    );
                  });
                })()}
              </div>
              
              {/* Next Button */}
              <button 
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-slate-400 dark:text-slate-400"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>
          </div>
        )}
      </div>
      
      {/* Note */}
      <div className="mt-4 text-center">
        <p className="text-xs text-slate-400 dark:text-slate-500">
          <span style={{ fontWeight: 600 }}>Note:</span> Students with 0 balance are automatically hidden from this list. 
          <a className="text-[#137fec] hover:underline ml-1" href="#">View Ineligible List</a>
        </p>
      </div>
    </>
  );
}
