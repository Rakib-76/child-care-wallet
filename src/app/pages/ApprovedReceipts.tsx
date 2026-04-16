import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../utils/api';
import { ReceiptsFilters } from '../components/receipts/ReceiptsFilters';
import { ApprovedTable } from '../components/receipts/ApprovedTable';
import { Pagination } from '../components/receipts/Pagination';

// API Response Interface
interface ApiApprovedReceipt {
  id: string;
  receipt_code: string;
  child_id: string;
  description?: string;
  role: string; // "parent" or "admin"
  receipt_image?: string;
  total_amount: string;
  status: string;
  created_at: string;
  updated_at?: string;
  items?: any[];
  child_name?: string; // May or may not be in response
  uploaded_by_id?: string;
}

interface ApiApprovedReceiptsResponse {
  success: boolean;
  data: ApiApprovedReceipt[];
}

// Transformed Receipt Interface for UI
interface Receipt {
  id: string;
  receipt_code: string;
  displayParent: string;
  displayChild: string;
  date: string;
  time: string;
  amount: string;
  allocation: string;
  allocationColor: 'purple' | 'blue' | 'emerald';
  approvedBy?: string;
  approvedDate?: string;
}

export function ApprovedReceipts() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChild, setSelectedChild] = useState('All Children');
  const [dateFilter, setDateFilter] = useState('All Time');
  
  // API state
  const [receipts, setReceipts] = useState<ApiApprovedReceipt[]>([]);
  const [childrenMap, setChildrenMap] = useState<Map<string, string>>(new Map()); // child_id -> child_name
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;

  // Fetch children to get child names
  const fetchChildren = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return;
      }

      const response = await apiClient.get('/admin/children');
      
      if (response.data.success === true && Array.isArray(response.data.data)) {
        const map = new Map<string, string>();
        response.data.data.forEach((child: any) => {
          const childId = child.child_id?.toString() || child.id?.toString();
          const childName = child.child_name || child.name || 'N/A';
          if (childId) {
            map.set(childId, childName);
          }
        });
        setChildrenMap(map);
      }
    } catch (err) {
      console.warn('Failed to fetch children for approved receipts:', err);
      // Continue without child names - we'll use child_id as fallback
    }
  }, []);

  // Fetch approved receipts from API
  const fetchApprovedReceipts = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // API requires api_token in request body for this endpoint
      const response = await apiClient.post<ApiApprovedReceiptsResponse>('/receipts/approve/list', {
        api_token: token
      });

      if (response.data.success === true && Array.isArray(response.data.data)) {
        setReceipts(response.data.data);
      } else {
        throw new Error('Invalid response format from server.');
      }
    } catch (err: any) {
      console.error('Error fetching approved receipts:', err);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load approved receipts. Please try again.');
      }
      
      setReceipts([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch data on component mount
  useEffect(() => {
    fetchApprovedReceipts();
    fetchChildren();
  }, [fetchApprovedReceipts, fetchChildren]);

  // Format date from API format (YYYY-MM-DD HH:MM:SS) to display format
  const formatDate = (dateString: string): { date: string; time: string } => {
    try {
      const date = new Date(dateString);
      const dateStr = date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
      const timeStr = date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
      return { date: dateStr, time: timeStr };
    } catch (e) {
      return { date: 'N/A', time: 'N/A' };
    }
  };

  // Transform API receipt to UI receipt format
  const transformReceipt = useCallback((apiReceipt: ApiApprovedReceipt): Receipt => {
    const { date, time } = formatDate(apiReceipt.created_at);
    
    // Get child name from map or API response
    const childName = apiReceipt.child_name || childrenMap.get(apiReceipt.child_id) || `Child ${apiReceipt.child_id}`;
    
    // Determine allocation badge based on role
    let allocation: string;
    let allocationColor: 'purple' | 'blue' | 'emerald';
    
    if (apiReceipt.role === 'admin') {
      allocation = 'Admin';
      allocationColor = 'purple';
    } else if (apiReceipt.role === 'parent') {
      allocation = 'Parent';
      allocationColor = 'blue';
    } else {
      allocation = 'Split';
      allocationColor = 'emerald';
    }

    // Format amount as currency
    const amount = parseFloat(apiReceipt.total_amount || '0').toFixed(2);
    const formattedAmount = `$${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    // Parent name - use role as label since API doesn't return parent name
    const parentName = apiReceipt.role === 'admin' 
      ? 'Admin' 
      : apiReceipt.role === 'parent' 
        ? 'Parent' 
        : 'Unknown';

    return {
      id: apiReceipt.id,
      receipt_code: apiReceipt.receipt_code,
      displayParent: parentName,
      displayChild: childName,
      date,
      time,
      amount: formattedAmount,
      allocation,
      allocationColor
    };
  }, [childrenMap]);

  // Get unique children list for filter - null-safe
  const childrenList = useMemo(() => {
    if (!Array.isArray(receipts)) {
      return [];
    }
    const uniqueChildren = Array.from(new Set(
      receipts
        .map(r => r.child_name || childrenMap.get(r.child_id) || `Child ${r.child_id}`)
        .filter((name): name is string => Boolean(name))
    ));
    return uniqueChildren.sort();
  }, [receipts, childrenMap]);

  // Filter receipts based on search, child, and date
  const filteredReceipts = useMemo(() => {
    // Safety check: ensure receipts is an array
    if (!Array.isArray(receipts) || receipts.length === 0) {
      return [];
    }

    const transformed = receipts.map(transformReceipt);
    const searchText = searchQuery.trim().toLowerCase();
    
    return transformed.filter(receipt => {
      // Search filter - searches by ID, code, name, or any identifier - null-safe
      const matchesSearch = searchText === '' || 
        [
          receipt.id,
          receipt.receipt_code,
          receipt.displayParent,
          receipt.displayChild
        ]
        .map(v => String(v || '').toLowerCase())
        .some(v => v.includes(searchText));

      // Child filter
      const matchesChild = selectedChild === 'All Children' || receipt.displayChild === selectedChild;

      // Date filter
      let matchesDate = true;
      const apiReceipt = receipts.find(r => r.id === receipt.id);
      if (apiReceipt && dateFilter !== 'All Time') {
        const receiptDate = new Date(apiReceipt.created_at);
        if (dateFilter === 'Last 7 Days') {
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          matchesDate = receiptDate >= sevenDaysAgo;
        } else if (dateFilter === 'Last 30 Days') {
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          matchesDate = receiptDate >= thirtyDaysAgo;
        } else if (dateFilter === 'This Month') {
          const now = new Date();
          matchesDate = receiptDate.getMonth() === now.getMonth() && 
                       receiptDate.getFullYear() === now.getFullYear();
        } else if (dateFilter === 'Last Month') {
          const now = new Date();
          const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          matchesDate = receiptDate >= lastMonth && receiptDate < thisMonth;
        }
      }

      return matchesSearch && matchesChild && matchesDate;
    });
  }, [receipts, searchQuery, selectedChild, dateFilter, transformReceipt]);

  // Calculate summary stats
  // Approved count = total from API (all approved receipts)
  const approvedCount = useMemo(() => {
    return receipts.length;
  }, [receipts]);

  // Total value = sum of filtered receipts (based on current filters)

  const totalValue = useMemo(() => {
    return filteredReceipts.reduce((sum, receipt) => {
      const amount = parseFloat(receipt.amount.replace(/[^0-9.-]+/g, '')) || 0;
      return sum + amount;
    }, 0);
  }, [filteredReceipts]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredReceipts.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredReceipts.slice(indexOfFirstItem, indexOfLastItem);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedChild, dateFilter]);

  const handleViewDetail = (receipt: Receipt) => {
    // Navigate to approved receipt detail page
    navigate(`/approved/${receipt.id}`, { state: { receipt } });
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
        {/* Page Title with Stats */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl tracking-tight text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
              Approved Receipts
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
              View all receipts that have been approved and processed.
            </p>
          </div>
          
          <div className="flex gap-3">
            <div className="bg-white dark:bg-slate-800 border border-green-200 dark:border-green-800 px-4 py-2 rounded-lg shadow-sm flex flex-col items-center justify-center min-w-[100px]">
              <span className="text-xs text-slate-500 uppercase tracking-wide" style={{ fontWeight: 500 }}>
                Approved
              </span>
              <span className="text-xl text-green-600 dark:text-green-400" style={{ fontWeight: 700 }}>
                {approvedCount}
              </span>
            </div>
            
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-lg shadow-sm flex flex-col items-center justify-center min-w-[100px]">
              <span className="text-xs text-slate-500 uppercase tracking-wide" style={{ fontWeight: 500 }}>
                Total Value
              </span>
              <span className="text-xl text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                ${totalValue.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
            <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
            <div className="flex-1">
              <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                {error}
              </p>
              <button
                onClick={fetchApprovedReceipts}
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
        
        {/* Main Content Card */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
          {/* Filters */}
          <ReceiptsFilters 
            viewMode={viewMode} 
            onViewModeChange={setViewMode} 
            searchQuery={searchQuery} 
            onSearchChange={setSearchQuery} 
            selectedChild={selectedChild} 
            onChildChange={setSelectedChild} 
            dateFilter={dateFilter} 
            onDateFilterChange={setDateFilter} 
            childrenList={childrenList}
          />
          
          {/* Loading State */}
          {isLoading ? (
            <div className="p-12 flex flex-col items-center justify-center">
              <span className="material-symbols-outlined text-[48px] text-slate-400 animate-spin mb-3">sync</span>
              <p className="text-sm text-slate-500 dark:text-slate-400">Loading approved receipts...</p>
            </div>
          ) : (
            <>
              {/* Table */}
              <ApprovedTable onViewDetail={handleViewDetail} viewMode={viewMode} receipts={currentItems} />
              
              {/* Pagination */}
              {filteredReceipts.length > 0 && (
                <Pagination 
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredReceipts.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={handlePageChange}
                  labelText="approved"
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
