import React, { useState, useEffect, useCallback } from 'react';
import { ChecklistTable } from '../components/daily-usage/ChecklistTable';
import { fetchServicesList } from '../services/servicesApi';
import apiClient from '../utils/api';

interface Service {
  id: string;
  name: string;
  count: number;
  serviceId: number; // Store the actual service ID from API
}

export function DailyUsage() {
  const [activeService, setActiveService] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [services, setServices] = useState<Service[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState<boolean>(false);

  /**
   * Map service name to a key for activeService state
   * This helps match service names from API to the activeService prop
   */
  const getServiceKey = (serviceName: string): string => {
    const name = serviceName.toLowerCase();
    if (name.includes('breakfast')) {
      return 'breakfast';
    } else if (name.includes('lunch') || name.includes('meal') || name.includes('food')) {
      return 'lunch';
    } else if (name.includes('morning') && name.includes('club')) {
      return 'morning-club';
    } else if (name.includes('walking') && name.includes('club')) {
      return 'walking-club';
    } else if (name.includes('morning') && !name.includes('club')) {
      return 'morning';
    } else if (name.includes('dinner')) {
      return 'dinner';
    } else if (name.includes('bus') || name.includes('transport')) {
      return 'bus';
    } else if (name.includes('aftercare') || name.includes('after') || name.includes('care')) {
      return 'aftercare';
    } else if (name.includes('enrichment') || name.includes('art') || name.includes('music')) {
      return 'enrichment';
    } else if (name.includes('extracurricular') || name.includes('sport') || name.includes('activity')) {
      return 'extracurriculars';
    }
    // Fallback: use a sanitized version of the name
    return name.replace(/\s+/g, '-').toLowerCase();
  };

  /**
   * Safely parse days_remaining from API response
   * Returns null if missing or invalid
   */
  const parseDaysRemaining = (value: string | number | null | undefined): number | null => {
    if (value === null || value === undefined) {
      return null;
    }
    const parsed = typeof value === 'string' ? parseInt(value, 10) : value;
    return isNaN(parsed) ? null : parsed;
  };

  /**
   * Fetch child count for a specific service
   * Counts only children that would be displayed (excluding 0-balance accounts)
   */
  const fetchServiceCount = async (serviceId: number): Promise<number> => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return 0;
      }

      const response = await apiClient.post('/service/children', {
        service_id: serviceId
      });

      // Handle different response formats
      let childrenData: any[] = [];
      
      if (response.data?.children && Array.isArray(response.data.children)) {
        childrenData = response.data.children;
      } else if (response.data?.success === true && Array.isArray(response.data.children)) {
        childrenData = response.data.children;
      } else if (response.data?.success === true && Array.isArray(response.data.data)) {
        childrenData = response.data.data;
      } else if (Array.isArray(response.data?.data)) {
        childrenData = response.data.data;
      } else if (Array.isArray(response.data)) {
        childrenData = response.data;
      }

      // Count ALL children assigned to the service (no filtering by balance)
      return childrenData.length;
    } catch (err: any) {
      console.warn(`Error fetching count for service ${serviceId}:`, err);
      return 0;
    }
  };

  /**
   * Fetch all services from API and set up the services list with counts
   */
  const fetchServices = useCallback(async () => {
    setIsLoadingServices(true);
    try {
      const apiServices = await fetchServicesList();
      
      // Transform API services to UI format
      const transformedServices: Service[] = apiServices.map((apiService) => {
        const serviceId = typeof apiService.id === 'string' ? parseInt(apiService.id, 10) : apiService.id;
        return {
          id: getServiceKey(apiService.name || ''),
          name: apiService.name || 'N/A',
          count: 0, // Will be updated below
          serviceId: isNaN(serviceId) ? 0 : serviceId
        };
      });

      // Set first service as active if no active service is set
      setActiveService(prev => {
        if (!prev && transformedServices.length > 0) {
          return transformedServices[0].id;
        }
        return prev;
      });

      // Fetch counts for all services in parallel
      const countPromises = transformedServices.map(async (service) => {
        if (service.serviceId > 0) {
          const count = await fetchServiceCount(service.serviceId);
          return { id: service.id, count };
        }
        return { id: service.id, count: 0 };
      });

      const countResults = await Promise.allSettled(countPromises);
      
      // Create a map of service ID to count
      const countMap = new Map<string, number>();
      countResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          countMap.set(transformedServices[index].id, result.value.count);
        }
      });

      // Update services with counts
      const servicesWithCounts = transformedServices.map(service => ({
        ...service,
        count: countMap.get(service.id) || 0
      }));

      setServices(servicesWithCounts);
    } catch (err: any) {
      console.error('Error fetching services:', err);
      // Keep empty services array on error
      setServices([]);
    } finally {
      setIsLoadingServices(false);
    }
  }, []);

  // Fetch services on component mount
  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
        {/* Page Header & Tabs */}
        <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl tracking-tight text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                  Today's Checklist
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                  Manage daily attendance and service usage. 0-balance accounts are hidden.
                </p>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
                  <input 
                    className="pl-9 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 focus:ring-1 focus:ring-[#137fec] focus:border-[#137fec] w-64" 
                    placeholder="Search student..." 
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
            </div>
            
            {/* Service Tabs */}
            <div className="flex items-center gap-6 overflow-x-auto">
              {isLoadingServices ? (
                <div className="flex items-center gap-2 text-slate-500">
                  <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                  <span className="text-sm">Loading services...</span>
                </div>
              ) : services.length === 0 ? (
                <div className="text-sm text-slate-500">No services available</div>
              ) : (
                services.map((service) => (
                  <button
                    key={service.id}
                    onClick={() => setActiveService(service.id)}
                    className={`pb-3 border-b-2 text-sm whitespace-nowrap px-1 transition-colors ${
                      activeService === service.id
                        ? 'border-[#137fec] text-[#137fec]'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                    style={{ fontWeight: activeService === service.id ? 600 : 500 }}
                  >
                    {service.name}
                    <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                      activeService === service.id
                        ? 'bg-[#137fec]/10 text-[#137fec]'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}>
                      {service.count}
                    </span>
                  </button>
                ))
              )}
            </div>
        </div>
        
        {/* Checklist Table */}
        {activeService && (
          <ChecklistTable activeService={activeService} searchQuery={searchQuery} />
        )}
      </div>
    </div>
  );
}