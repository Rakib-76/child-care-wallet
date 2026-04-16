import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import apiClient from '../utils/api';
import { ReceiptsFilters } from '../components/receipts/ReceiptsFilters';
import { AllReceiptsTable } from '../components/receipts/AllReceiptsTable';
import { Pagination } from '../components/receipts/Pagination';

// API Response Interface
interface ApiAllReceipt {
  receipt_id: string;
  receipt_code: string;
  status: string;
  total_amount: string;
  uploaded_by: string;
  uploaded_by_id: string;
  child: {
    id: string;
    name: string;
  };
  receipt_image_url?: string;
  created_at: string;
  items?: any[];
}

interface ApiAllReceiptsResponse {
  success: boolean;
  total: number;
  data: ApiAllReceipt[];
}

// Transformed Receipt Interface for UI
interface Receipt {
  id: string;
  receipt_code: string;
  parentName: string;
  childName: string;
  date: string;
  time: string;
  amount: string;
  allocation: string;
  allocationColor: 'purple' | 'blue' | 'emerald';
  status: string;
}

export function AllReceipts() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChild, setSelectedChild] = useState('All Children');
  const [dateFilter, setDateFilter] = useState('Last 7 Days');
  
  // API state
  const [receipts, setReceipts] = useState<ApiAllReceipt[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;

  // Fetch all receipts from API
  const fetchAllReceipts = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      const response = await apiClient.get<ApiAllReceiptsResponse>('/receipts');

      if (response.data.success === true && Array.isArray(response.data.data)) {
        setReceipts(response.data.data);
        setTotalCount(response.data.total || response.data.data.length);
      } else {
        throw new Error('Invalid response format from server.');
      }
    } catch (err: any) {
      console.error('Error fetching all receipts:', err);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load receipts. Please try again.');
      }
      
      setReceipts([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch data on component mount
  useEffect(() => {
    fetchAllReceipts();
  }, [fetchAllReceipts]);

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
  const transformReceipt = useCallback((apiReceipt: ApiAllReceipt): Receipt => {
    const { date, time } = formatDate(apiReceipt.created_at);
    
    // Determine allocation badge
    let allocation: string;
    let allocationColor: 'purple' | 'blue' | 'emerald';
    
    if (apiReceipt.uploaded_by === 'admin') {
      allocation = 'Admin';
      allocationColor = 'purple';
    } else if (apiReceipt.uploaded_by === 'parent') {
      allocation = 'Parent';
      allocationColor = 'blue';
    } else {
      allocation = 'Split';
      allocationColor = 'emerald';
    }

    // Format amount as currency
    const amount = parseFloat(apiReceipt.total_amount || '0').toFixed(2);
    const formattedAmount = `$${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    // Parent name - use uploaded_by as label
    const parentName = apiReceipt.uploaded_by === 'admin' 
      ? 'Admin' 
      : apiReceipt.uploaded_by === 'parent' 
        ? 'Parent' 
        : 'Unknown';

    return {
      id: apiReceipt.receipt_id,
      receipt_code: apiReceipt.receipt_code,
      parentName,
      childName: apiReceipt.child?.name || 'N/A',
      date,
      time,
      amount: formattedAmount,
      allocation,
      allocationColor,
      status: apiReceipt.status || 'pending'
    };
  }, []);

  // Get unique children list for filter - null-safe
  const childrenList = useMemo(() => {
    if (!Array.isArray(receipts)) {
      return [];
    }
    const uniqueChildren = Array.from(new Set(
      receipts
        .map(r => r.child?.name)
        .filter((name): name is string => Boolean(name))
    ));
    return uniqueChildren.sort();
  }, [receipts]);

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
          receipt.parentName,
          receipt.childName
        ]
        .map(v => String(v || '').toLowerCase())
        .some(v => v.includes(searchText));

      // Child filter
      const matchesChild = selectedChild === 'All Children' || receipt.childName === selectedChild;

      // Date filter
      let matchesDate = true;
      const apiReceipt = receipts.find(r => r.receipt_id === receipt.id);
      if (apiReceipt) {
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
  // Total count = response.total from API
  const totalReceipts = useMemo(() => {
    return totalCount;
  }, [totalCount]);

  // Total value = sum of total_amount from all receipts
  const totalValue = useMemo(() => {
    return receipts.reduce((sum, receipt) => {
      const amount = parseFloat(receipt.total_amount || '0');
      return sum + amount;
    }, 0);
  }, [receipts]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredReceipts.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredReceipts.slice(indexOfFirstItem, indexOfLastItem);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedChild, dateFilter]);

  const handleViewDetail = async (receipt: Receipt) => {
    try {
      // Extract numeric receipt_id from receipt.id
      // receipt.id is the receipt_id from API (e.g., "73" or numeric string)
      const receiptId = receipt.id;
      
      if (!receiptId) {
        Swal.fire({
          icon: 'error',
          title: 'Error!',
          text: 'Receipt ID not found. Please try again.',
          confirmButtonText: 'OK',
          confirmButtonColor: '#dc2626'
        });
        return;
      }

      // Show loading indicator
      Swal.fire({
        title: 'Loading...',
        text: 'Fetching receipt details...',
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });

      // Fetch receipt details from API
      const response = await apiClient.post('/receipt/details', {
        receipt_id: receiptId
      });

      // Close loading indicator
      Swal.close();

      if (response.data.success === true && response.data.data) {
        const receiptDetails = response.data.data;
        
        // Merge API details with existing receipt data
        const enrichedReceipt = {
          ...receipt,
          ...receiptDetails
        };

        // Navigate to the correct detail page based on receipt status
        if (receipt.status === 'pending') {
          navigate(`/receipts/${receiptId}`, { state: { receipt: enrichedReceipt, receiptDetails } });
        } else if (receipt.status === 'approved') {
          navigate(`/approved/${receiptId}`, { state: { receipt: enrichedReceipt, receiptDetails } });
        } else if (receipt.status === 'rejected') {
          navigate(`/rejected/${receiptId}`, { state: { receipt: enrichedReceipt, receiptDetails } });
        } else {
          // Default to generic receipt detail
          navigate(`/receipts/${receiptId}`, { state: { receipt: enrichedReceipt, receiptDetails } });
        }
      } else {
        throw new Error(response.data.message || 'Failed to fetch receipt details.');
      }
    } catch (err: any) {
      // Close loading indicator
      Swal.close();
      
      console.error('Error fetching receipt details:', err);
      
      let errorMessage = 'Failed to fetch receipt details. Please try again.';
      
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
      } else if (err.response?.status === 404) {
        errorMessage = 'Receipt not found.';
      } else if (err.response?.status === 422) {
        errorMessage = 'Invalid receipt ID.';
      } else if (err.response?.status >= 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.message) {
        errorMessage = err.message;
      }

      // Show error alert
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
    }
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
              All Receipts
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
              Complete overview of all receipt submissions across all statuses.
            </p>
          </div>
          
          <div className="flex gap-3">
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-lg shadow-sm flex flex-col items-center justify-center min-w-[100px]">
              <span className="text-xs text-slate-500 uppercase tracking-wide" style={{ fontWeight: 500 }}>
                Total
              </span>
              <span className="text-xl text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                {totalReceipts}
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
                onClick={fetchAllReceipts}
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
              <p className="text-sm text-slate-500 dark:text-slate-400">Loading all receipts...</p>
            </div>
          ) : (
            <>
              {/* Table */}
              <AllReceiptsTable onViewDetail={handleViewDetail} receipts={currentItems} />
              
              {/* Pagination */}
              {filteredReceipts.length > 0 && (
                <Pagination 
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredReceipts.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={handlePageChange}
                  labelText="total"
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
