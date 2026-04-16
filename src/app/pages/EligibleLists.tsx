import React, { useState, useEffect, useCallback } from 'react';
import { EligibleListsTable } from '../components/daily-usage/EligibleListsTable';
import { fetchServicesList } from '../services/servicesApi';
import apiClient from '../utils/api';

interface Service {
  id: string; // Service ID as string (for activeService state)
  name: string;
  count: number;
  serviceId: number; // Actual service ID from API
}

export function EligibleLists() {
  const [activeService, setActiveService] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [services, setServices] = useState<Service[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState<boolean>(false);

  /**
   * Map service name to a key for activeService state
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
    // Fallback: use service ID as key
    return name.replace(/\s+/g, '-').toLowerCase();
  };

  /**
   * Fetch eligible children count for a specific service (only children with balance > 0)
   */
  const fetchEligibleCount = async (serviceId: number): Promise<number> => {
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

      // Count only eligible children (balance > 0)
      const eligibleCount = childrenData.filter((child: any) => {
        const daysRemaining = child.remaining_days || child.days_remaining || child.balance;
        const balance = typeof daysRemaining === 'string' ? parseInt(daysRemaining, 10) : daysRemaining;
        return balance !== null && balance !== undefined && balance > 0;
      }).length;

      return eligibleCount;
    } catch (err: any) {
      console.warn(`Error fetching eligible count for service ${serviceId}:`, err);
      return 0;
    }
  };

  /**
   * Fetch all services from API and set up the services list with eligible counts
   */
  const fetchServices = useCallback(async () => {
    setIsLoadingServices(true);
    try {
      const apiServices = await fetchServicesList();
      
      // Transform API services to UI format
      const transformedServices: Service[] = apiServices.map((apiService) => {
        const serviceId = typeof apiService.id === 'string' ? parseInt(apiService.id, 10) : apiService.id;
        return {
          id: String(serviceId), // Use service ID as key for reliable matching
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

      // Fetch eligible counts for all services in parallel
      const countPromises = transformedServices.map(async (service) => {
        if (service.serviceId > 0) {
          const count = await fetchEligibleCount(service.serviceId);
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
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl tracking-tight text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                  Eligible Lists
                </h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                  View and export lists of children with available balances for specific services.
                </p>
              </div>
              
              <div className="flex gap-3">
                <button className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-all" style={{ fontWeight: 500 }}>
                  <span className="material-symbols-outlined text-[18px]">print</span>
                  Print View
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-[#137fec] hover:bg-[#0f6bd0] text-white text-sm rounded-lg shadow-sm shadow-[#137fec]/30 transition-all" style={{ fontWeight: 500 }}>
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  Export CSV
                </button>
              </div>
            </div>
            
            {/* Main Card */}
            <div className="bg-white dark:bg-[#1a2632] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col min-h-[600px]">
              {/* Filter Bar */}
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row items-center justify-between gap-4">
                {/* Service Tabs */}
                <div className="bg-slate-100 dark:bg-slate-800/50 p-1 rounded-lg flex items-center gap-1 w-full lg:w-auto overflow-x-auto">
                  {isLoadingServices ? (
                    <div className="flex items-center gap-2 text-slate-500 px-4">
                      <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                      <span className="text-sm">Loading services...</span>
                    </div>
                  ) : services.length === 0 ? (
                    <div className="text-sm text-slate-500 px-4">No services available</div>
                  ) : (
                    services.map((service) => (
                      <button
                        key={service.id}
                        onClick={() => setActiveService(service.id)}
                        className={`px-4 py-1.5 rounded-md text-sm transition-all whitespace-nowrap ${
                          activeService === service.id
                            ? 'bg-white dark:bg-slate-700 text-[#137fec] shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
                        }`}
                        style={{ fontWeight: 500 }}
                      >
                        {service.name}
                        {service.count > 0 && (
                          <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${
                            activeService === service.id
                              ? 'bg-[#137fec]/10 text-[#137fec]'
                              : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-400'
                          }`}>
                            {service.count}
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
                
                {/* Search and Filter */}
                <div className="flex items-center gap-3 w-full lg:w-auto">
                  <div className="relative flex-1 lg:w-64">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
                    <input 
                      className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-1 focus:ring-[#137fec] focus:border-[#137fec] placeholder-slate-400" 
                      placeholder="Search child name..." 
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <button 
                    className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:text-[#137fec] hover:border-[#137fec]/50 transition-colors" 
                    title="Filter Settings"
                  >
                    <span className="material-symbols-outlined text-[20px]">filter_list</span>
                  </button>
                </div>
              </div>
              
              {/* Table Component */}
              <EligibleListsTable activeService={activeService} searchQuery={searchQuery} />
            </div>
      </div>
    </div>
  );
}
