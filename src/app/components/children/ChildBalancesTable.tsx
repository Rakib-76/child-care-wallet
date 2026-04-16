import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../utils/api';

interface Service {
  icon: string;
  name: string;
  days: number;
  status: 'ok' | 'low' | 'blocked';
}

interface Child {
  id: string;
  name: string;
  initials: string;
  color: string;
  parent: string;
  phone: string;
  services: Service[];
  profile_image?: string | null;
}

// API Response Interfaces
interface ApiService {
  service_id: string;
  service_name: string;
  sub_service_id: string | null;
  sub_service_name: string | null;
  daily_rate: string;
  total_amount: string;
  days_remaining: string;
  status: string;
}

interface ApiParent {
  id?: string;
  name?: string;
  user_name?: string;
  full_name?: string;
  phone?: string;
  email?: string;
}

interface ApiChild {
  child_id: string;
  child_name: string;
  profile_image: string | null;
  age: string;
  date_of_birth: string | null;
  status: string;
  important_note: string | null;
  parents: ApiParent[];
  services: ApiService[];
}

interface ApiChildrenResponse {
  success: boolean;
  data: ApiChild[];
  message?: string;
}

export function ChildBalancesTable() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  // API state
  const [children, setChildren] = useState<Child[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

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
    const colors = ['blue', 'purple', 'pink', 'orange'];
    return colors[index % colors.length];
  };

  // Get service icon based on service name
  const getServiceIcon = (serviceName: string): string => {
    const name = serviceName.toLowerCase();
    if (name.includes('lunch') || name.includes('breakfast') || name.includes('meal') || name.includes('food')) {
      return 'restaurant';
    } else if (name.includes('bus') || name.includes('transport')) {
      return 'directions_bus';
    } else if (name.includes('aftercare') || name.includes('care')) {
      return 'cottage';
    } else if (name.includes('enrichment') || name.includes('art') || name.includes('music')) {
      return 'palette';
    } else if (name.includes('sport') || name.includes('extracurricular') || name.includes('activity')) {
      return 'sports_soccer';
    } else if (name.includes('morning')) {
      return 'wb_twilight';
    }
    return 'check_circle';
  };

  // Determine status based on days_remaining
  const getStatusFromDays = (daysRemaining: number): 'ok' | 'low' | 'blocked' => {
    if (daysRemaining === 0) {
      return 'blocked';
    } else if (daysRemaining < 5) {
      return 'low';
    }
    return 'ok';
  };

  // Transform API child to UI child format
  const transformChild = (apiChild: ApiChild, index: number): Child => {
    // Get parent name from parents array (first parent if available)
    const firstParent = apiChild.parents && apiChild.parents.length > 0 ? apiChild.parents[0] : null;
    const parentName = firstParent?.full_name || firstParent?.name || firstParent?.user_name || 'N/A';
    const parentPhone = firstParent?.phone || 'N/A';

    // Transform services
    const services: Service[] = (apiChild.services || []).map((apiService) => {
      const daysRemaining = parseInt(apiService.days_remaining || '0', 10);
      
      // Show sub-service name if allocated, otherwise show main service name
      const displayName = apiService.sub_service_name 
        ? apiService.sub_service_name 
        : apiService.service_name;
      
      // Use sub-service name for icon if available, otherwise use service name
      const iconName = apiService.sub_service_name || apiService.service_name;
      
      return {
        icon: getServiceIcon(iconName),
        name: displayName,
        days: daysRemaining,
        status: getStatusFromDays(daysRemaining)
      };
    });

    return {
      id: `#ST-${apiChild.child_id}`,
      name: apiChild.child_name,
      initials: generateInitials(apiChild.child_name),
      color: getColorByIndex(index),
      parent: parentName,
      phone: parentPhone,
      services: services,
      profile_image: apiChild.profile_image
    };
  };

  // Fetch children from API
  const fetchChildren = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      const response = await apiClient.get<ApiChildrenResponse>('/admin/children');

      if (response.data.success === true && Array.isArray(response.data.data)) {
        const transformedChildren = response.data.data.map((apiChild, index) => 
          transformChild(apiChild, index)
        );
        setChildren(transformedChildren);
      } else {
        throw new Error('Invalid response format from server.');
      }
    } catch (err: any) {
      console.error('Error fetching children:', err);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load child balances. Please try again.');
      }
      
      setChildren([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch children on component mount
  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  // Fallback children data (for when API fails or no data)
  const fallbackChildren: Child[] = [
    {
      id: '#ST-2023-001',
      name: 'Leo Baker',
      initials: 'LB',
      color: 'blue',
      parent: 'Sarah Baker',
      phone: '+1 (555) 012-3456',
      services: [
        { icon: 'restaurant', name: 'Lunch', days: 24, status: 'ok' },
        { icon: 'directions_bus', name: 'Bus', days: 15, status: 'ok' }
      ]
    },
    {
      id: '#ST-2023-042',
      name: 'Emma Johnson',
      initials: 'EJ',
      color: 'purple',
      parent: 'Michael Johnson',
      phone: '+1 (555) 987-6543',
      services: [
        { icon: 'restaurant', name: 'Lunch', days: 2, status: 'low' },
        { icon: 'cottage', name: 'Aftercare', days: 0, status: 'blocked' }
      ]
    },
    {
      id: '#ST-2023-112',
      name: 'Sophia Lee',
      initials: 'SL',
      color: 'pink',
      parent: 'David Lee',
      phone: '+1 (555) 246-8135',
      services: [
        { icon: 'directions_bus', name: 'Transport', days: 45, status: 'ok' },
        { icon: 'palette', name: 'Enrichment', days: 12, status: 'ok' },
        { icon: 'sports_soccer', name: 'Extracurriculars', days: 8, status: 'ok' }
      ]
    },
    {
      id: '#ST-2023-156',
      name: 'Aiden Miller',
      initials: 'AM',
      color: 'orange',
      parent: 'Emily Miller',
      phone: '+1 (555) 369-1472',
      services: [
        { icon: 'restaurant', name: 'Lunch', days: 8, status: 'ok' }
      ]
    },
    {
      id: '#ST-2023-178',
      name: 'Olivia Davis',
      initials: 'OD',
      color: 'blue',
      parent: 'Jennifer Davis',
      phone: '+1 (555) 741-8529',
      services: [
        { icon: 'restaurant', name: 'Lunch', days: 18, status: 'ok' },
        { icon: 'cottage', name: 'Aftercare', days: 22, status: 'ok' }
      ]
    },
    {
      id: '#ST-2023-203',
      name: 'Noah Wilson',
      initials: 'NW',
      color: 'purple',
      parent: 'Robert Wilson',
      phone: '+1 (555) 852-9630',
      services: [
        { icon: 'directions_bus', name: 'Bus', days: 3, status: 'low' },
        { icon: 'restaurant', name: 'Lunch', days: 5, status: 'low' }
      ]
    },
    {
      id: '#ST-2023-225',
      name: 'Ava Martinez',
      initials: 'AM',
      color: 'pink',
      parent: 'Carlos Martinez',
      phone: '+1 (555) 963-7410',
      services: [
        { icon: 'palette', name: 'Enrichment', days: 30, status: 'ok' },
        { icon: 'sports_soccer', name: 'Extracurriculars', days: 15, status: 'ok' }
      ]
    },
    {
      id: '#ST-2023-247',
      name: 'Liam Anderson',
      initials: 'LA',
      color: 'orange',
      parent: 'Amanda Anderson',
      phone: '+1 (555) 159-3578',
      services: [
        { icon: 'restaurant', name: 'Lunch', days: 0, status: 'blocked' }
      ]
    },
    {
      id: '#ST-2023-268',
      name: 'Isabella Taylor',
      initials: 'IT',
      color: 'blue',
      parent: 'Thomas Taylor',
      phone: '+1 (555) 357-1592',
      services: [
        { icon: 'directions_bus', name: 'Transport', days: 28, status: 'ok' },
        { icon: 'cottage', name: 'Aftercare', days: 18, status: 'ok' },
        { icon: 'restaurant', name: 'Lunch', days: 25, status: 'ok' }
      ]
    },
    {
      id: '#ST-2023-289',
      name: 'Mason Brown',
      initials: 'MB',
      color: 'purple',
      parent: 'Lisa Brown',
      phone: '+1 (555) 486-2791',
      services: [
        { icon: 'restaurant', name: 'Lunch', days: 12, status: 'ok' },
        { icon: 'sports_soccer', name: 'Extracurriculars', days: 2, status: 'low' }
      ]
    },
    {
      id: '#ST-2023-301',
      name: 'Charlotte Garcia',
      initials: 'CG',
      color: 'pink',
      parent: 'Maria Garcia',
      phone: '+1 (555) 624-8013',
      services: [
        { icon: 'cottage', name: 'Aftercare', days: 35, status: 'ok' },
        { icon: 'palette', name: 'Enrichment', days: 20, status: 'ok' }
      ]
    },
    {
      id: '#ST-2023-324',
      name: 'Ethan Rodriguez',
      initials: 'ER',
      color: 'orange',
      parent: 'Sofia Rodriguez',
      phone: '+1 (555) 791-3468',
      services: [
        { icon: 'directions_bus', name: 'Bus', days: 0, status: 'blocked' },
        { icon: 'restaurant', name: 'Lunch', days: 1, status: 'low' }
      ]
    },
    {
      id: '#ST-2023-345',
      name: 'Amelia White',
      initials: 'AW',
      color: 'blue',
      parent: 'James White',
      phone: '+1 (555) 135-7924',
      services: [
        { icon: 'restaurant', name: 'Lunch', days: 40, status: 'ok' },
        { icon: 'directions_bus', name: 'Transport', days: 38, status: 'ok' }
      ]
    },
    {
      id: '#ST-2023-367',
      name: 'Lucas Harris',
      initials: 'LH',
      color: 'purple',
      parent: 'Patricia Harris',
      phone: '+1 (555) 802-4691',
      services: [
        { icon: 'cottage', name: 'Aftercare', days: 4, status: 'low' },
        { icon: 'palette', name: 'Enrichment', days: 0, status: 'blocked' }
      ]
    },
    {
      id: '#ST-2023-389',
      name: 'Mia Thompson',
      initials: 'MT',
      color: 'pink',
      parent: 'Christopher Thompson',
      phone: '+1 (555) 246-9173',
      services: [
        { icon: 'sports_soccer', name: 'Extracurriculars', days: 22, status: 'ok' },
        { icon: 'restaurant', name: 'Lunch', days: 28, status: 'ok' },
        { icon: 'directions_bus', name: 'Bus', days: 19, status: 'ok' }
      ]
    }
  ];

  // Use API children if available, otherwise use fallback
  const displayChildren = children.length > 0 ? children : fallbackChildren;

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
      purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
      pink: 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400',
      orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ok':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800" style={{ fontWeight: 700 }}>
            OK
          </span>
        );
      case 'low':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800" style={{ fontWeight: 700 }}>
            LOW
          </span>
        );
      case 'blocked':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] bg-white text-red-700 border border-red-200 dark:bg-red-900/40 dark:text-red-400 dark:border-red-800" style={{ fontWeight: 700 }}>
            BLOCKED
          </span>
        );
      default:
        return null;
    }
  };

  const getDaysColor = (status: string) => {
    switch (status) {
      case 'low':
        return 'text-amber-600 dark:text-amber-400';
      case 'blocked':
        return 'text-red-600 dark:text-red-400';
      default:
        return 'text-slate-600 dark:text-slate-400';
    }
  };

  const getServiceRowClasses = (status: string) => {
    if (status === 'blocked') {
      return 'bg-red-50/50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30';
    }
    return 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700';
  };

  // Filter children based on search query and selected service
  const filteredChildren = displayChildren.filter(child => {
    // Search filter - check child name, parent name, or ID
    const matchesSearch = searchQuery === '' || 
      child.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      child.parent.toLowerCase().includes(searchQuery.toLowerCase()) ||
      child.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Service filter - check if child has the selected service
    const matchesService = selectedService === '' ||
      child.services.some(service => 
        service.name.toLowerCase().includes(selectedService.toLowerCase())
      );
    
    return matchesSearch && matchesService;
  });

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredChildren.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredChildren.length / itemsPerPage);

  const handlePageChange = (pageNumber: number) => {
    setCurrentPage(pageNumber);
  };

  return (
    <div className="bg-white dark:bg-[#1a2632] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-900/30 flex items-start gap-3">
          <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
          <div className="flex-1">
            <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
              {error}
            </p>
            <button
              onClick={fetchChildren}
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

      {/* Search and Filters Bar */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-[#1a2632]">
        <div className="flex items-center gap-4">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">search</span>
            <input 
              className="pl-10 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg w-64 focus:ring-[#137fec] focus:border-[#137fec] dark:bg-slate-800 dark:text-white" 
              placeholder="Search children..." 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="relative hidden sm:block">
            <select className="pl-3 pr-10 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 focus:ring-[#137fec] focus:border-[#137fec] appearance-none cursor-pointer"
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
            >
              <option value="">All Services</option>
              <option value="lunch">Lunch</option>
              <option value="bus">Bus / Transport</option>
              <option value="aftercare">Aftercare</option>
              <option value="enrichment">Enrichment</option>
              <option value="extracurriculars">Extracurriculars</option>
            </select>
            <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-[18px] pointer-events-none">expand_more</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
            Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredChildren.length)} of {filteredChildren.length} students
          </span>
          <div className="flex gap-1">
            <button 
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </button>
            <button 
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Loading State */}
      {isLoading ? (
        <div className="p-12 flex flex-col items-center justify-center">
          <span className="material-symbols-outlined text-[48px] text-slate-400 animate-spin mb-3">sync</span>
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading child balances...</p>
        </div>
      ) : (
        <>
          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700" style={{ fontWeight: 600 }}>
                <tr>
                  <th className="px-6 py-4">Child Name</th>
                  <th className="px-6 py-4">Parent Name</th>
                  <th className="px-6 py-4 w-2/5">Service Balance Breakdown</th>
                </tr>
              </thead>
              
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {currentItems.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <span className="material-symbols-outlined text-slate-300 dark:text-slate-700 text-[64px]">
                          account_balance_wallet
                        </span>
                        <h3 className="text-lg text-slate-700 dark:text-slate-300" style={{ fontWeight: 600 }}>
                          No Children Found
                        </h3>
                        <p className="text-sm text-slate-500">
                          {error ? 'Failed to load data. Please try again.' : 'No children match your search criteria.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentItems.map((child, index) => (
              <tr key={index} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group">
                <td className="px-6 py-4 align-top">
                  <div className="flex items-center gap-3">
                    {(() => {
                      const imageUrl = child.profile_image;
                      if (imageUrl) {
                        return (
                          <div className="relative">
                            <img 
                              src={imageUrl} 
                              alt={child.name}
                              className="h-9 w-9 rounded-full object-cover ring-2 ring-slate-200 dark:ring-slate-700"
                              onError={(e) => {
                                // Hide image on error and show avatar fallback
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                const fallback = target.nextElementSibling as HTMLElement;
                                if (fallback) {
                                  fallback.style.display = 'flex';
                                }
                              }}
                            />
                            <div 
                              className={`h-9 w-9 rounded-full flex items-center justify-center text-xs ${getColorClasses(child.color)} absolute top-0 left-0`}
                              style={{ 
                                fontWeight: 700,
                                display: 'none'
                              }}
                            >
                              {child.initials}
                            </div>
                          </div>
                        );
                      }
                      return (
                        <div className={`h-9 w-9 rounded-full flex items-center justify-center text-xs ${getColorClasses(child.color)}`} style={{ fontWeight: 700 }}>
                          {child.initials}
                        </div>
                      );
                    })()}
                    <div>
                      <p className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                        {child.name}
                      </p>
                      <p className="text-xs text-slate-500">ID: {child.id}</p>
                    </div>
                  </div>
                </td>
                
                <td className="px-6 py-4 align-top">
                  <div className="flex flex-col">
                    <span className="text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                      {child.parent}
                    </span>
                    <span className="text-xs text-slate-500">{child.phone}</span>
                  </div>
                </td>
                
                <td className="px-6 py-4 align-top">
                  <div className="flex flex-col gap-2">
                    {child.services.map((service, serviceIndex) => (
                      <div 
                        key={serviceIndex}
                        className={`flex items-center justify-between p-2 rounded border ${getServiceRowClasses(service.status)}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className={`material-symbols-outlined text-[16px] ${service.status === 'blocked' ? 'text-red-400' : 'text-slate-400'}`}>
                            {service.icon}
                          </span>
                          <span className="text-xs text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                            {service.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-xs font-mono ${getDaysColor(service.status)}`} style={{ fontWeight: 600 }}>
                            {service.days} Days
                          </span>
                          {getStatusBadge(service.status)}
                        </div>
                      </div>
                    ))}
                  </div>
                </td>
              </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
      
      {/* Pagination Footer */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#1a2632] flex items-center justify-between">
        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-slate-500">
              Showing <span style={{ fontWeight: 500 }}>{indexOfFirstItem + 1}</span> to <span style={{ fontWeight: 500 }}>{Math.min(indexOfLastItem, filteredChildren.length)}</span> of <span style={{ fontWeight: 500 }}>{filteredChildren.length}</span> results
            </p>
          </div>
          
          <div>
            <nav aria-label="Pagination" className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
              <button 
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed" 
                style={{ fontWeight: 500 }}
              >
                <span className="sr-only">Previous</span>
                <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              </button>
              
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let pageNumber;
                if (totalPages <= 5) {
                  pageNumber = i + 1;
                } else if (currentPage <= 3) {
                  pageNumber = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNumber = totalPages - 4 + i;
                } else {
                  pageNumber = currentPage - 2 + i;
                }
                
                return (
                  <button 
                    key={i}
                    onClick={() => handlePageChange(pageNumber)}
                    className={`relative inline-flex items-center px-4 py-2 border border-slate-300 dark:border-slate-700 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 ${
                      currentPage === pageNumber 
                        ? 'bg-[#137fec] text-white border-[#137fec] hover:bg-[#137fec] dark:hover:bg-[#137fec]' 
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                    style={{ fontWeight: 500 }}
                  >
                    {pageNumber}
                  </button>
                );
              })}
              
              <button 
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed" 
                style={{ fontWeight: 500 }}
              >
                <span className="sr-only">Next</span>
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}