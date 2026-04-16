import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import apiClient from '../utils/api';
import { ReceiptImagePreview } from '../components/receipt-detail/ReceiptImagePreview';
import { RejectedReceiptInfo } from '../components/receipt-detail/RejectedReceiptInfo';

export function RejectedReceiptDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const receiptData = location.state?.receipt;
  const receiptDetails = location.state?.receiptDetails;
  
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiData, setApiData] = useState<any>(null);

  // Format date from API format (YYYY-MM-DD HH:MM:SS) to display format
  const formatDate = (dateString: string): { date: string; time: string; fullDate: string } => {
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
      const fullDateStr = date.toLocaleDateString('en-US', { 
        month: 'long', 
        day: 'numeric', 
        year: 'numeric' 
      });
      return { date: dateStr, time: timeStr, fullDate: fullDateStr };
    } catch (e) {
      return { date: 'N/A', time: 'N/A', fullDate: 'N/A' };
    }
  };

  // Format rejection reason - capitalize first letter
  const formatRejectionReason = (reason: string): string => {
    if (!reason) return 'No reason provided';
    return reason.charAt(0).toUpperCase() + reason.slice(1);
  };

  // Fetch receipt details from API
  const fetchReceiptDetails = useCallback(async () => {
    const receiptId = id || receiptData?.id;
    
    if (!receiptId) {
      console.warn('No receipt ID available for fetching details');
      return;
    }

    // If we already have receiptDetails from navigation state, use it
    if (receiptDetails) {
      setApiData(receiptDetails);
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiClient.post('/receipt/details', {
        receipt_id: receiptId
      });

      if (response.data.success === true && response.data.data) {
        setApiData(response.data.data);
      }
    } catch (err: any) {
      console.error('Error fetching receipt details:', err);
    } finally {
      setIsLoading(false);
    }
  }, [id, receiptData, receiptDetails]);

  useEffect(() => {
    fetchReceiptDetails();
  }, [fetchReceiptDetails]);

  // Transform API data to receipt format expected by RejectedReceiptInfo
  const transformReceiptData = () => {
    // Use API data if available, otherwise fall back to receiptData or defaults
    if (apiData) {
      const receiptInfo = apiData.receipt || {};
      const childInfo = apiData.child || {};
      const { date, time, fullDate } = formatDate(receiptInfo.created_at || '');
      
      // Format rejection date with time
      const rejectedDateFormatted = receiptInfo.created_at 
        ? `${date} at ${time}` 
        : 'N/A';
      
      // Determine rejected by (use uploaded_by or default to Admin)
      const rejectedBy = receiptInfo.uploaded_by === 'parent' 
        ? 'Parent' 
        : receiptInfo.uploaded_by === 'admin' 
          ? 'Admin' 
          : 'Admin';

      return {
        id: receiptInfo.id || id || 'N/A',
        transactionId: receiptInfo.receipt_code || 'N/A',
        status: 'Rejected',
        submittedDate: fullDate || 'N/A',
        submittedTime: time || 'N/A',
        rejectedDate: rejectedDateFormatted,
        rejectedBy: rejectedBy,
        amount: parseFloat(receiptInfo.total_amount || '0'),
        transactionDate: fullDate || 'N/A',
        vendor: 'N/A', // Not provided in API
        imageUrl: receiptInfo.receipt_image_url || '',
        imageFileName: receiptInfo.receipt_image_url?.split('/').pop() || 'receipt.jpg',
        imageFileSize: 'N/A', // Not provided in API
        rejectionReason: formatRejectionReason(receiptInfo.reject_reason || ''),
        parent: {
          name: 'N/A', // Not provided in API response
          initials: 'NA',
          email: 'N/A'
        },
        child: {
          name: childInfo.name || 'N/A',
          ageGroup: 'N/A' // Not provided in API
        },
        historyLog: [
          {
            event: 'Submitted by Parent',
            date: receiptInfo.created_at ? `${date} at ${time}` : 'N/A',
            details: 'via Mobile App',
            status: 'past'
          },
          {
            event: 'Rejected by Admin',
            date: rejectedDateFormatted,
            details: 'Manual Review',
            note: formatRejectionReason(receiptInfo.reject_reason || ''),
            status: 'rejected'
          }
        ]
      };
    }

    // Fallback to receiptData or default
    return receiptData || {
    id: 'RC-9982',
    transactionId: '8839-2991-002',
    status: 'Rejected',
    submittedDate: 'October 24, 2023',
    submittedTime: '4:30 PM',
    rejectedDate: 'Oct 25, 2023 at 10:42 AM',
    rejectedBy: 'Admin Sarah L.',
    amount: 450.00,
    transactionDate: 'October 24, 2023',
    vendor: 'Sunshine Daycare Supplies',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuATqtDZS1Mbff1oGx4UbSFgg6aJkjlE9R7mhmfK_3GXYUXn_lKhOHfbhTo2y3Py7WHZ7ZkZJCW9GsaDfgTuYIX1JIuNbcXO3LynYfhgGmZ4ttBYttWaMOuAJQvupdAsh-uM_Foe7WIYq6nGDGeAyW1MkHgv_Imyc1De1fKWc7qqGXOTRoXEAturXApR2y1452l44sV2tf5rZMX632czO9N49yDwj595RRukEdQBpQSz5sV2oL9R3c9HNLyl8hiCQ_MR_lHE6W0b8Ao',
    imageFileName: 'receipt_scan_241023.jpg',
    imageFileSize: '2.4 MB',
    rejectionReason: 'The uploaded image is blurry and the transaction date is cut off at the bottom. We cannot verify if this expense occurred within the eligible service period. Please re-upload a clear, full photo of the receipt.',
    parent: {
      name: 'Sarah Jenkins',
      initials: 'SJ',
      email: 'sarah.j@example.com'
    },
    child: {
      name: 'Leo Jenkins',
      ageGroup: 'Toddler'
    },
    historyLog: [
      {
        event: 'Submitted by Parent',
        date: 'Oct 24, 2023 at 4:30 PM',
        details: 'via Mobile App',
        status: 'past'
      },
      {
        event: 'System Auto-Scan',
        date: 'Oct 24, 2023 at 4:31 PM',
        details: 'OCR Confidence: Low (45%)',
        status: 'past'
      },
      {
        event: 'Rejected by Admin',
        date: 'Oct 25, 2023 at 10:42 AM',
        details: 'Manual Review',
        note: 'Image was blurry and date was cut off.',
        status: 'rejected'
      }
    ]
  };
  };

  const receipt = transformReceiptData();

  const handleBackToList = () => {
    navigate('/rejected');
  };

  if (isLoading) {
    return (
      <div className="flex-1 overflow-y-auto bg-[#f8fafc] dark:bg-[#101922] p-8">
        <div className="max-w-[1600px] mx-auto flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[48px] text-slate-400 animate-spin">sync</span>
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading receipt details...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[#f8fafc] dark:bg-[#101922] p-8">
      <div className="max-w-[1600px] mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-6">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl text-slate-900 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
                    Receipt #{receipt.id}
                  </h1>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-800/50" style={{ fontWeight: 700 }}>
                    <span className="material-symbols-outlined text-[14px]">block</span>
                    REJECTED
                  </span>
                </div>
                <p className="text-sm text-slate-500">
                  Transaction Detail View • Submitted on {receipt.submittedDate}
                </p>
              </div>
              
              <div className="flex items-center gap-3">
                <button 
                  onClick={handleBackToList}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
                  style={{ fontWeight: 500 }}
                >
                  <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                  Back to List
                </button>
              </div>
            </div>
            
            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Receipt Image */}
              <div className="lg:col-span-5 xl:col-span-4">
                <ReceiptImagePreview 
                  imageUrl={receipt.imageUrl}
                  fileName={receipt.imageFileName}
                  fileSize={receipt.imageFileSize}
                />
              </div>
              
              {/* Right Column: Details */}
              <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-6">
                <RejectedReceiptInfo receipt={receipt} />
              </div>
            </div>
      </div>
    </div>
  );
}