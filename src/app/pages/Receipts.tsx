import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import apiClient from '../utils/api';
import { ReceiptsPageTitle } from '../components/receipts/ReceiptsPageTitle';
import { ReceiptsFilters } from '../components/receipts/ReceiptsFilters';
import { ReceiptsTable } from '../components/receipts/ReceiptsTable';
import { Pagination } from '../components/receipts/Pagination';
import { ReceiptActionModal } from '../components/receipts/ReceiptActionModal';

// API Response Interface
interface ApiReceipt {
  id: string;
  receipt_code: string;
  total_amount: string;
  created_at: string;
  uploaded_by: string;
  uploaded_by_id: string;
  child_id: string;
  child_name: string;
  status: string;
}

interface ApiReceiptsResponse {
  success: boolean;
  total: number;
  data: ApiReceipt[];
}

// Transformed Receipt Interface for UI
interface Receipt {
  id: string;
  receipt_code: string;
  parent: string;
  child: string;
  child_id: string;
  date: string;
  time: string;
  amount: string;
  allocation: string;
  allocationColor: 'purple' | 'blue' | 'emerald';
  status: string;
  uploaded_by: string;
}

export function Receipts() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChild, setSelectedChild] = useState('All Children');
  const [dateFilter, setDateFilter] = useState('Last 7 Days');
  
  // API state
  const [receipts, setReceipts] = useState<ApiReceipt[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;

  // Modal and action state
  const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Fetch pending receipts from API
  const fetchPendingReceipts = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      const response = await apiClient.get<ApiReceiptsResponse>('/receipts/pending');

      if (response.data.success === true && Array.isArray(response.data.data)) {
        setReceipts(response.data.data);
        setTotalCount(response.data.total || response.data.data.length);
      } else {
        throw new Error('Invalid response format from server.');
      }
    } catch (err: any) {
      console.error('Error fetching pending receipts:', err);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load pending receipts. Please try again.');
      }
      
      setReceipts([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch receipts on component mount
  useEffect(() => {
    fetchPendingReceipts();
  }, [fetchPendingReceipts]);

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
  const transformReceipt = useCallback((apiReceipt: ApiReceipt): Receipt => {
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

    // For parent name, we'll use uploaded_by as a label since the API doesn't return parent name
    // In a real scenario, you might need to fetch parent details separately using uploaded_by_id
    const parentName = apiReceipt.uploaded_by === 'admin' 
      ? 'Admin' 
      : apiReceipt.uploaded_by === 'parent' 
        ? 'Parent' 
        : 'Unknown';

    return {
      id: apiReceipt.id,
      receipt_code: apiReceipt.receipt_code,
      parent: parentName,
      child: apiReceipt.child_name || 'N/A',
      child_id: apiReceipt.child_id,
      date,
      time,
      amount: formattedAmount,
      allocation,
      allocationColor,
      status: apiReceipt.status || 'pending',
      uploaded_by: apiReceipt.uploaded_by
    };
  }, []);

  // Get unique children list for filter - null-safe
  const childrenList = useMemo(() => {
    if (!Array.isArray(receipts)) {
      return [];
    }
    const uniqueChildren = Array.from(new Set(
      receipts
        .map(r => r.child_name)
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
          receipt.uploaded_by,
          receipt.child,
          receipt.parent
        ]
        .map(v => String(v || '').toLowerCase())
        .some(v => v.includes(searchText));

      // Child filter
      const matchesChild = selectedChild === 'All Children' || receipt.child === selectedChild;

      // Date filter
      let matchesDate = true;
      if (dateFilter === 'Last 7 Days') {
        const receiptDate = new Date(receipts.find(r => r.id === receipt.id)?.created_at || '');
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        matchesDate = receiptDate >= sevenDaysAgo;
      } else if (dateFilter === 'Last 30 Days') {
        const receiptDate = new Date(receipts.find(r => r.id === receipt.id)?.created_at || '');
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        matchesDate = receiptDate >= thirtyDaysAgo;
      } else if (dateFilter === 'This Month') {
        const receiptDate = new Date(receipts.find(r => r.id === receipt.id)?.created_at || '');
        const now = new Date();
        matchesDate = receiptDate.getMonth() === now.getMonth() && 
                     receiptDate.getFullYear() === now.getFullYear();
      } else if (dateFilter === 'Last Month') {
        const receiptDate = new Date(receipts.find(r => r.id === receipt.id)?.created_at || '');
        const now = new Date();
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        matchesDate = receiptDate >= lastMonth && receiptDate < thisMonth;
      }

      return matchesSearch && matchesChild && matchesDate;
    });
  }, [receipts, searchQuery, selectedChild, dateFilter]);

  // Calculate total value from filtered receipts
  const totalValue = useMemo(() => {
    return filteredReceipts.reduce((sum, receipt) => {
      const amount = parseFloat(receipt.amount.replace(/[^0-9.-]+/g, '')) || 0;
      return sum + amount;
    }, 0);
  }, [filteredReceipts]);

  // Update total count based on filtered receipts (for display in summary card)
  const displayTotalCount = useMemo(() => {
    return filteredReceipts.length;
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

  const handleViewDetail = async (receipt: Receipt) => {
    try {
      // Extract receipt_id from receipt.id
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

        // Navigate to receipt detail page with enriched data
        navigate(`/receipts/${receiptId}`, { state: { receipt: enrichedReceipt, receiptDetails } });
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

  const handleActionClick = (receipt: Receipt) => {
    setSelectedReceipt(receipt);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedReceipt(null);
  };

  // Handle pagination after item removal
  const adjustPaginationAfterRemoval = useCallback((receiptId: string) => {
    setReceipts(prev => {
      const updated = prev.filter(r => r.id !== receiptId);
      setTotalCount(updated.length);
      
      // Transform and filter to calculate pagination
      const transformed = updated.map(transformReceipt);
      
      // Apply current filters to get filtered count
      const filtered = transformed.filter(receipt => {
        const searchText = searchQuery.trim().toLowerCase();
        const matchesSearch = searchText === '' || 
          [
            receipt.id,
            receipt.receipt_code,
            receipt.uploaded_by,
            receipt.child,
            receipt.parent
          ]
          .map(v => String(v || '').toLowerCase())
          .some(v => v.includes(searchText));
        const matchesChild = selectedChild === 'All Children' || receipt.child === selectedChild;
        
        // Date filter logic
        let matchesDate = true;
        const apiReceipt = updated.find(r => r.id === receipt.id);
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
      
      const newTotalPages = Math.ceil(filtered.length / itemsPerPage);
      
      // If current page is empty after removal, go to previous page
      setCurrentPage(prevPage => {
        if (prevPage > newTotalPages && newTotalPages > 0) {
          return newTotalPages;
        } else if (newTotalPages === 0) {
          return 1;
        }
        return prevPage;
      });
      
      return updated;
    });
  }, [searchQuery, selectedChild, dateFilter, itemsPerPage, transformReceipt]);

  // Approve receipt handler
  const handleApprove = useCallback(async (receiptId: string) => {
    setIsProcessing(true);
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Call approve API
      const response = await apiClient.post('/receipts/approve', {
        receipt_id: parseInt(receiptId)
      });

      if (response.data.success === true) {
        // Remove receipt from pending list and adjust pagination
        adjustPaginationAfterRemoval(receiptId);

        // Fetch latest approved receipts (optional - to refresh approved list)
        try {
          await apiClient.get('/receipts/approve/list');
        } catch (err) {
          // Silently fail - approved list refresh is optional
          console.warn('Failed to refresh approved receipts list:', err);
        }

        // Show success alert using SweetAlert2
        Swal.fire({
          icon: 'success',
          title: 'Receipt Approved!',
          text: response.data.message || 'Receipt has been approved successfully.',
          timer: 3000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });
      } else {
        throw new Error(response.data.message || 'Failed to approve receipt.');
      }
    } catch (err: any) {
      console.error('Error approving receipt:', err);
      
      // Extract error message
      let errorMessage = 'An error occurred while approving the receipt. Please try again.';
      
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
        // apiClient interceptor will handle redirect
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to approve receipts.';
      } else if (err.response?.status >= 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err.message) {
        errorMessage = err.message;
      }

      // Show error alert using SweetAlert2
      Swal.fire({
        icon: 'error',
        title: 'Approval Failed!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      
      throw err; // Re-throw to prevent modal from closing
    } finally {
      setIsProcessing(false);
    }
  }, [adjustPaginationAfterRemoval]);

  // Reject receipt handler
  const handleReject = useCallback(async (receiptId: string, rejectReason: string) => {
    setIsProcessing(true);
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Call reject API
      const response = await apiClient.post('/receipts/reject', {
        receipt_id: parseInt(receiptId),
        reject_reason: rejectReason
      });

      if (response.data.success === true) {
        // Remove receipt from pending list and adjust pagination
        adjustPaginationAfterRemoval(receiptId);

        // Fetch latest rejected receipts list to ensure Rejected Receipts page is up to date
        try {
          await apiClient.get('/receipts/rejected/list');
        } catch (err) {
          // Silently fail - rejected list refresh is optional
          console.warn('Failed to refresh rejected receipts list:', err);
        }

        // Show success alert using SweetAlert2
        Swal.fire({
          icon: 'success',
          title: 'Receipt Rejected!',
          text: response.data.message || 'Receipt has been rejected successfully.',
          timer: 3000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });
      } else {
        throw new Error(response.data.message || 'Failed to reject receipt.');
      }
    } catch (err: any) {
      console.error('Error rejecting receipt:', err);
      
      // Extract error message
      let errorMessage = 'An error occurred while rejecting the receipt. Please try again.';
      
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
        // apiClient interceptor will handle redirect
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to reject receipts.';
      } else if (err.response?.status >= 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err.message) {
        errorMessage = err.message;
      }

      // Show error alert using SweetAlert2
      Swal.fire({
        icon: 'error',
        title: 'Rejection Failed!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      
      throw err; // Re-throw to prevent modal from closing
    } finally {
      setIsProcessing(false);
    }
  }, [adjustPaginationAfterRemoval]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
        {/* Page Title with Stats */}
        <ReceiptsPageTitle 
          pendingCount={displayTotalCount} 
          totalValue={totalValue} 
        />
        
        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
            <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
            <div className="flex-1">
              <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                {error}
              </p>
              <button
                onClick={fetchPendingReceipts}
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
              <p className="text-sm text-slate-500 dark:text-slate-400">Loading pending receipts...</p>
            </div>
          ) : (
            <>
              {/* Table */}
              <ReceiptsTable 
                onViewDetail={handleViewDetail}
                onActionClick={handleActionClick}
                viewMode={viewMode} 
                receipts={currentItems} 
              />
              
              {/* Pagination */}
              {filteredReceipts.length > 0 && (
                <Pagination 
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredReceipts.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={handlePageChange}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Action Modal */}
      <ReceiptActionModal
        isOpen={isModalOpen}
        receipt={selectedReceipt}
        onClose={handleCloseModal}
        onApprove={handleApprove}
        onReject={handleReject}
        onViewDetail={handleViewDetail}
        isProcessing={isProcessing}
      />

    </div>
  );
}
