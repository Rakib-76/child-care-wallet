import React, { useState, useEffect } from 'react';
import { AssignServicesModal } from './AssignServicesModal';
import { ViewChildServicesModal } from './ViewChildServicesModal';

interface ChildrenTableProps {
  onChildClick?: (child: any) => void;
  children?: any[];
  onRefresh?: () => void;
}

export function ChildrenTable({ onChildClick, children: childrenProp, onRefresh }: ChildrenTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedChildForAssign, setSelectedChildForAssign] = useState<any | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedChildForView, setSelectedChildForView] = useState<any | null>(null);
  const itemsPerPage = 10;
  
  const defaultChildren = [
    {
      id: '#ST-2023-001',
      name: 'Emma Johnson',
      initials: 'EJ',
      color: 'indigo',
      parent: 'Sarah Johnson',
      phone: '+1 (555) 234-5678',
      services: ['Full Day', 'Lunch'],
      daysRemaining: 25,
      daysStatus: 'high',
      status: 'active'
    },
    {
      id: '#ST-2023-002',
      name: 'Liam Smith',
      initials: 'LS',
      color: 'purple',
      parent: 'Michael Smith',
      phone: '+1 (555) 345-6789',
      services: ['Half Day AM', 'Transport'],
      daysRemaining: 12,
      daysStatus: 'medium',
      status: 'active'
    },
    {
      id: '#ST-2023-003',
      name: 'Olivia Brown',
      initials: 'OB',
      color: 'pink',
      parent: 'Jennifer Brown',
      phone: '+1 (555) 456-7890',
      services: ['Full Day', 'Lunch', 'After School'],
      daysRemaining: 5,
      daysStatus: 'warning',
      status: 'active'
    },
    {
      id: '#ST-2023-004',
      name: 'Noah Davis',
      initials: 'ND',
      color: 'orange',
      parent: 'David Davis',
      phone: '+1 (555) 567-8901',
      services: ['Half Day PM'],
      daysRemaining: 2,
      daysStatus: 'critical',
      status: 'active'
    },
    {
      id: '#ST-2023-005',
      name: 'Ava Martinez',
      initials: 'AM',
      color: 'slate',
      parent: 'Maria Martinez',
      phone: null,
      services: ['Full Day', 'Transport'],
      daysRemaining: 0,
      daysStatus: 'none',
      status: 'blocked'
    },
    {
      id: '#ST-2023-006',
      name: 'Ethan Wilson',
      initials: 'EW',
      color: 'indigo',
      parent: 'Robert Wilson',
      phone: '+1 (555) 678-9012',
      services: ['Half Day AM', 'Lunch'],
      daysRemaining: 18,
      daysStatus: 'high',
      status: 'active'
    },
    {
      id: '#ST-2023-007',
      name: 'Sophia Garcia',
      initials: 'SG',
      color: 'purple',
      parent: 'Carlos Garcia',
      phone: '+1 (555) 789-0123',
      services: ['Full Day', 'After School', 'Transport'],
      daysRemaining: 8,
      daysStatus: 'medium',
      status: 'active'
    },
    {
      id: '#ST-2023-008',
      name: 'Mason Rodriguez',
      initials: 'MR',
      color: 'pink',
      parent: 'Lisa Rodriguez',
      phone: '+1 (555) 890-1234',
      services: ['Half Day PM', 'Lunch'],
      daysRemaining: 15,
      daysStatus: 'medium',
      status: 'active'
    },
    {
      id: '#ST-2023-009',
      name: 'Isabella Lee',
      initials: 'IL',
      color: 'orange',
      parent: 'James Lee',
      phone: '+1 (555) 901-2345',
      services: ['Full Day'],
      daysRemaining: 4,
      daysStatus: 'warning',
      status: 'active'
    },
    {
      id: '#ST-2023-010',
      name: 'Lucas Anderson',
      initials: 'LA',
      color: 'slate',
      parent: 'Patricia Anderson',
      phone: '+1 (555) 012-3456',
      services: ['Half Day AM', 'Transport', 'Lunch'],
      daysRemaining: 22,
      daysStatus: 'high',
      status: 'active'
    },
    {
      id: '#ST-2023-011',
      name: 'Mia Thomas',
      initials: 'MT',
      color: 'indigo',
      parent: 'Christopher Thomas',
      phone: null,
      services: ['Full Day', 'After School'],
      daysRemaining: 1,
      daysStatus: 'critical',
      status: 'active'
    },
    {
      id: '#ST-2023-012',
      name: 'Aiden Taylor',
      initials: 'AT',
      color: 'purple',
      parent: 'Amanda Taylor',
      phone: '+1 (555) 123-4567',
      services: ['Half Day PM'],
      daysRemaining: 10,
      daysStatus: 'medium',
      status: 'active'
    },
    {
      id: '#ST-2023-013',
      name: 'Charlotte Moore',
      initials: 'CM',
      color: 'pink',
      parent: 'Daniel Moore',
      phone: '+1 (555) 234-5670',
      services: ['Full Day', 'Lunch', 'Transport'],
      daysRemaining: 30,
      daysStatus: 'high',
      status: 'active'
    },
    {
      id: '#ST-2023-014',
      name: 'Jackson White',
      initials: 'JW',
      color: 'orange',
      parent: 'Michelle White',
      phone: '+1 (555) 345-6781',
      services: ['Half Day AM', 'After School'],
      daysRemaining: 6,
      daysStatus: 'warning',
      status: 'active'
    },
    {
      id: '#ST-2023-015',
      name: 'Amelia Harris',
      initials: 'AH',
      color: 'slate',
      parent: 'Kevin Harris',
      phone: '+1 (555) 456-7892',
      services: ['Full Day'],
      daysRemaining: 0,
      daysStatus: 'none',
      status: 'blocked'
    }
  ];

  const children = (childrenProp && childrenProp.length > 0) ? childrenProp : defaultChildren;

  const getColorClasses = (color: string) => {
    const colors = {
      indigo: 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 ring-indigo-100 dark:ring-indigo-800',
      purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 ring-purple-100 dark:ring-purple-800',
      slate: 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 ring-slate-200 dark:ring-slate-700',
      pink: 'bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400 ring-pink-100 dark:ring-pink-800',
      orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 ring-orange-100 dark:ring-orange-800'
    };
    return colors[color as keyof typeof colors] || colors.indigo;
  };

  const getDaysRemainingClasses = (status: string) => {
    const statuses = {
      high: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/10 dark:text-emerald-400 dark:border-emerald-900/20',
      critical: 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-900/10 dark:text-rose-400 dark:border-rose-900/20',
      medium: 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-900/10 dark:text-blue-400 dark:border-blue-900/20',
      warning: 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/10 dark:text-amber-400 dark:border-amber-900/20',
      none: 'bg-slate-50 text-slate-500 border-slate-100 dark:bg-slate-900/10 dark:text-slate-400 dark:border-slate-900/20'
    };
    return statuses[status as keyof typeof statuses] || statuses.high;
  };

  const filteredChildren = children.filter(child => {
    // Search by name, parent, or ID
    const matchesSearch = searchQuery === '' || 
      child.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      child.parent.toLowerCase().includes(searchQuery.toLowerCase()) ||
      child.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Filter by status
    const matchesStatus = statusFilter === 'all' || child.status === statusFilter;
    
    // Filter by service
    const matchesService = serviceFilter === 'all' || child.services.includes(serviceFilter);
    
    return matchesSearch && matchesStatus && matchesService;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredChildren.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filteredChildren.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, serviceFilter]);

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of table
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle menu toggle
  const handleMenuToggle = (childId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent row click
    setOpenMenuId(openMenuId === childId ? null : childId);
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setOpenMenuId(null);
    };
    if (openMenuId) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [openMenuId]);

  // Handle View button click
  const handleView = (child: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenMenuId(null);
    setSelectedChildForView(child);
    setIsViewModalOpen(true);
  };

  // Handle view modal close
  const handleViewModalClose = () => {
    setIsViewModalOpen(false);
    setSelectedChildForView(null);
  };

  // Handle Assign button click
  const handleAssign = (child: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenMenuId(null);
    setSelectedChildForAssign(child);
    setIsAssignModalOpen(true);
  };

  // Handle assign modal close
  const handleAssignModalClose = () => {
    setIsAssignModalOpen(false);
    setSelectedChildForAssign(null);
  };

  // Handle successful service assignment
  const handleAssignSuccess = () => {
    if (onRefresh) {
      onRefresh();
    }
  };

  return (
    <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
      {/* Search and Filters Bar */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-[#1e293b]">
        <div className="flex items-center gap-4">
          <div className="relative group">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px] group-focus-within:text-[#137fec] transition-colors">search</span>
            <input 
              className="pl-10 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg w-72 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] dark:bg-slate-800 dark:text-white transition-all placeholder-slate-400" 
              placeholder="Search by name, ID or parent..." 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="h-8 w-px bg-slate-100 dark:bg-slate-700 mx-2"></div>
          
          <div className="flex gap-2">
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="inline-flex items-center px-2.5 py-1 rounded-md text-xs bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border-0 focus:ring-2 focus:ring-[#137fec]/20" 
              style={{ fontWeight: 500 }}
            >
              <option value="all">Status: All</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>
            
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="inline-flex items-center px-2.5 py-1 rounded-md text-xs bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border-0 focus:ring-2 focus:ring-[#137fec]/20" 
              style={{ fontWeight: 500 }}
            >
              <option value="all">Service: All</option>
              <option value="Full Day">Full Day</option>
              <option value="Half Day AM">Half Day AM</option>
              <option value="Lunch">Lunch</option>
              <option value="After School">After School</option>
              <option value="Transport">Transport</option>
            </select>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
            Showing {filteredChildren.length > 0 ? startIndex + 1 : 0}-{Math.min(endIndex, filteredChildren.length)} of {filteredChildren.length} students
          </span>
          <div className="flex rounded-md shadow-sm border border-slate-200 dark:border-slate-700 divide-x divide-slate-200 dark:divide-slate-700">
            <button 
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-2 py-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-l-md transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
            <button 
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="px-2 py-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-r-md transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50/50 dark:bg-slate-800/30 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700" style={{ fontWeight: 600 }}>
            <tr>
              <th className="px-6 py-4 cursor-pointer hover:text-slate-700 dark:hover:text-slate-300 transition-colors group">
                <div className="flex items-center gap-1">
                  Child Name
                  <span className="material-symbols-outlined text-[14px] opacity-0 group-hover:opacity-100 transition-opacity">arrow_downward</span>
                </div>
              </th>
              <th className="px-6 py-4">Parent / Guardian</th>
              <th className="px-6 py-4">Active Services</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right"></th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {currentItems.map((child, index) => {
              const isLastItem = index === currentItems.length - 1;
              return (
              <tr 
                key={index} 
                onClick={() => onChildClick && onChildClick(child)}
                className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer ${
                  child.status === 'blocked' ? 'bg-slate-50/50 dark:bg-slate-800/20' : ''
                }`}
              >
                <td className="px-6 py-4 align-middle">
                  <div className={`flex items-center gap-3 ${child.status === 'blocked' ? 'opacity-60' : ''}`}>
                    {(() => {
                      const imageUrl = child.profile_image || child.profileImage;
                      if (imageUrl) {
                        return (
                          <img 
                            src={imageUrl} 
                            alt={child.name}
                            className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-200 dark:ring-slate-700"
                            onError={(e) => {
                              // Hide image on error and show avatar fallback
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                            }}
                          />
                        );
                      }
                      return (
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center text-sm ring-1 ${getColorClasses(child.color)}`} style={{ fontWeight: 700 }}>
                          {child.initials}
                        </div>
                      );
                    })()}
                    <div>
                      <p className={`text-slate-900 dark:text-white ${child.status === 'blocked' ? 'dark:text-slate-300' : ''}`} style={{ fontWeight: 600 }}>
                        {child.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                        {child.id}
                      </p>
                    </div>
                  </div>
                </td>
                
                <td className={`px-6 py-4 align-middle ${child.status === 'blocked' ? 'opacity-60' : ''}`}>
                  <div className="flex flex-col">
                    <span className={`text-slate-700 dark:text-slate-300 ${child.status === 'blocked' ? 'text-slate-600 dark:text-slate-400' : ''}`} style={{ fontWeight: 500 }}>
                      {child.parent}
                    </span>
                    {child.phone ? (
                      <span className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">call</span>
                        {child.phone}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 mt-0.5 italic">No contact info</span>
                    )}
                  </div>
                </td>
                
                <td className={`px-6 py-4 align-middle ${child.status === 'blocked' ? 'opacity-60' : ''}`}>
                  {child.services.length > 0 ? (
                    <div className="flex flex-wrap gap-2 max-w-xs">
                      {child.services.map((service, idx) => (
                        <span 
                          key={idx}
                          className="px-2.5 py-0.5 rounded-md text-[11px] bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700" 
                          style={{ fontWeight: 500 }}
                        >
                          {service}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 italic">No active services</span>
                  )}
                </td>
                
                <td className="px-6 py-4 align-middle">
                  {child.status === 'active' ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/10 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20" style={{ fontWeight: 500 }}>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-slate-100 text-slate-600 ring-1 ring-slate-300/50 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700" style={{ fontWeight: 500 }}>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                      Blocked
                    </span>
                  )}
                </td>
                
                <td className="px-6 py-4 text-right align-middle relative">
                  <div className="relative">
                    <button 
                      onClick={(e) => handleMenuToggle(child.id, e)}
                      className="p-2 text-slate-400 hover:text-[#137fec] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
                      title="More options"
                    >
                      <span className="material-symbols-outlined text-[20px]">more_horiz</span>
                    </button>
                    
                    {/* Dropdown Menu */}
                    {openMenuId === child.id && (
                      <div className={`absolute right-0 mt-2 w-40 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 z-50 py-1 ${
                        isLastItem ? 'bottom-full mb-2' : 'top-full mt-2'
                      }`}>
                        <button
                          onClick={(e) => handleView(child, e)}
                          className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px]">visibility</span>
                          <span style={{ fontWeight: 500 }}>View</span>
                        </button>
                        <button
                          onClick={(e) => handleAssign(child, e)}
                          className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px]">assignment</span>
                          <span style={{ fontWeight: 500 }}>Assign</span>
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            )})}
          </tbody>
        </table>
      </div>
      
      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#1e293b] flex items-center justify-between">
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Displaying <span className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{startIndex + 1}</span> to <span className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{Math.min(endIndex, filteredChildren.length)}</span> of <span className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{filteredChildren.length}</span> students
              </p>
            </div>
            
            <div>
              <nav aria-label="Pagination" className="isolate inline-flex -space-x-px rounded-md shadow-sm">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center rounded-l-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 dark:ring-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <span className="sr-only">Previous</span>
                  <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                </button>
                
                {/* Page Numbers */}
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      aria-current={currentPage === pageNum ? 'page' : undefined}
                      className={`relative inline-flex items-center px-4 py-2 text-sm ring-1 ring-inset ring-slate-300 dark:ring-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 focus:z-20 focus:outline-offset-0 transition-colors ${
                        currentPage === pageNum
                          ? 'z-10 bg-[#137fec] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#137fec]'
                          : 'text-slate-900 dark:text-slate-200'
                      }`}
                      style={{ fontWeight: 600 }}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                
                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <span className="relative inline-flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-400 ring-1 ring-inset ring-slate-300 dark:ring-slate-700" style={{ fontWeight: 600 }}>
                    ...
                  </span>
                )}
                
                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <button
                    onClick={() => handlePageChange(totalPages)}
                    className="relative inline-flex items-center px-4 py-2 text-sm text-slate-900 dark:text-slate-200 ring-1 ring-inset ring-slate-300 dark:ring-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 focus:z-20 focus:outline-offset-0 transition-colors"
                    style={{ fontWeight: 600 }}
                  >
                    {totalPages}
                  </button>
                )}
                
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="relative inline-flex items-center rounded-r-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 dark:ring-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <span className="sr-only">Next</span>
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Assign Services Modal */}
      <AssignServicesModal
        isOpen={isAssignModalOpen}
        onClose={handleAssignModalClose}
        child={selectedChildForAssign}
        onAssignSuccess={handleAssignSuccess}
      />

      {/* View Child Services Modal */}
      <ViewChildServicesModal
        isOpen={isViewModalOpen}
        onClose={handleViewModalClose}
        child={selectedChildForView}
        onRefresh={handleAssignSuccess}
      />
    </div>
  );
}