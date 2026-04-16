import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import apiClient from '../utils/api';
import { ReceiptImagePreview } from '../components/receipt-detail/ReceiptImagePreview';
import { ApprovedReceiptInfo } from '../components/receipt-detail/ApprovedReceiptInfo';

export function ApprovedReceiptDetail() {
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
      }) + ' at ' + timeStr;
      return { date: dateStr, time: timeStr, fullDate: fullDateStr };
    } catch (e) {
      return { date: 'N/A', time: 'N/A', fullDate: 'N/A' };
    }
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

  // Transform API data to receipt format expected by ApprovedReceiptInfo
  const transformReceiptData = () => {
    // Use API data if available, otherwise fall back to receiptData or defaults
    if (apiData) {
      const receiptInfo = apiData.receipt || {};
      const childInfo = apiData.child || {};
      const items = apiData.items || [];
      const { date, time, fullDate } = formatDate(receiptInfo.created_at || '');
      
      // Calculate total from items if available
      const totalFromItems = items.reduce((sum: number, item: any) => {
        return sum + parseFloat(item.amount || '0');
      }, 0);
      
      const totalAmount = parseFloat(receiptInfo.total_amount || '0') || totalFromItems;

      // Transform items to allocation format
      const allocation = items.map((item: any, index: number) => {
        const colors = ['blue', 'purple', 'emerald', 'orange', 'yellow'];
        return {
          name: item.service_name || `Service ${index + 1}`,
          amount: parseFloat(item.amount || '0'),
          color: colors[index % colors.length]
        };
      });

      return {
        id: receiptInfo.id || receiptInfo.receipt_code || id || 'R-2023-8492',
        status: 'Approved',
        submittedDate: fullDate || 'October 23, 2023 at 4:32 PM',
        approvedAmount: totalAmount,
        originalAmount: totalAmount,
        transactionDate: date || 'Oct 23, 2023',
        vendor: 'N/A', // Not provided in API
        paymentMethod: 'N/A', // Not provided in API
        category: 'Childcare Services',
        imageUrl: receiptInfo.receipt_image_url || '',
        parent: {
          name: 'N/A', // Not provided in API response
          initials: 'NA',
          role: 'Parent / Guardian'
        },
        child: {
          name: childInfo.name || 'N/A',
          initials: childInfo.name ? childInfo.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : 'NA',
          grade: 'N/A', // Not provided in API
          room: 'N/A' // Not provided in API
        },
        allocation: allocation.length > 0 ? allocation : [
          { name: 'Weekly Lunch', amount: 50.00, color: 'blue' },
          { name: 'Aftercare Program', amount: 70.00, color: 'purple' }
        ],
        auditTrail: [
          {
            action: 'Receipt Approved',
            date: fullDate || 'Oct 24, 2023 at 10:42 AM',
            user: 'Admin',
            note: 'Amounts match the weekly rate perfectly. Service allocation verified.',
            status: 'completed'
          },
          {
            action: 'Receipt Submitted',
            date: fullDate || 'Oct 23, 2023 at 4:32 PM',
            user: receiptInfo.uploaded_by === 'parent' ? 'Parent' : 'Admin',
            note: null,
            status: 'pending'
          }
        ]
      };
    }

    // Fallback to receiptData or default
    return receiptData || {
    id: 'R-2023-8492',
    status: 'Approved',
    submittedDate: 'October 23, 2023 at 4:32 PM',
    approvedAmount: 120.00,
    originalAmount: 120.00,
    transactionDate: 'Oct 23, 2023',
    vendor: 'Kindercare Learning Ctr',
    paymentMethod: 'Visa •••• 4242',
    category: 'Childcare Services',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCBS7L1K68P_TgpziJUmgUcTKo6nGxLWdYm62JLCE4Um0fMyBWZRETyS1EyvKp0YlMI1-s3lDJYoIE2fTX1WYIqKY5pVrmJPNT7MNcaa_ms97yqtQUN9eT1Sy_4IlFhk1zORqijFAe__MkfCb8XwAjTFK-W7H0ZbIX9T6eeq6VPxDidkHk1Do4VI_JCOFWzwjrdkvD4t2afvqN5PRhPJV5DFxrzF4phYmWcG_G5wvm15Gu_T9UWCnuZPVS8O1yJ0Lz53SyflIXXwlU',
    parent: {
      name: 'John Doe',
      initials: 'JD',
      role: 'Parent / Guardian'
    },
    child: {
      name: 'Alice Doe',
      initials: 'AD',
      grade: 'Pre-K',
      room: 'Room 4B'
    },
    allocation: [
      { name: 'Weekly Lunch', amount: 50.00, color: 'blue' },
      { name: 'Aftercare Program', amount: 70.00, color: 'purple' }
    ],
    auditTrail: [
      {
        action: 'Receipt Approved',
        date: 'Oct 24, 2023 at 10:42 AM',
        user: 'Sarah Jenkins (Admin)',
        note: 'Amounts match the weekly rate perfectly. Service allocation verified.',
        status: 'completed'
      },
      {
        action: 'Receipt Submitted',
        date: 'Oct 23, 2023 at 4:32 PM',
        user: 'John Doe',
        note: null,
        status: 'pending'
      }
    ]
  };
  };

  const receipt = transformReceiptData();

  const handlePrint = () => {
    console.log('Printing receipt...');
  };

  const handleDownload = () => {
    console.log('Downloading receipt...');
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
    // <div className="flex-1 flex flex-col h-full overflow-hidden relative">
    // {/* Top Header - Action buttons only, breadcrumbs in Layout Header */}
    // <div className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-end px-6 shrink-0 z-10">
    //     <div className="flex items-center gap-4">
    //       <button className="size-8 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
    //         <span className="material-symbols-outlined text-[20px]">search</span>
    //       </button>
    //       <button className="size-8 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 relative">
    //         <span className="material-symbols-outlined text-[20px]">notifications</span>
    //         <span className="absolute top-2 right-2 size-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900"></span>
    //       </button>
    //     </div>
    //   </div>
    <div className="flex-1 overflow-y-auto bg-[#f8fafc] dark:bg-[#101922] p-8">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <h1 className="text-2xl text-slate-900 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
                Receipt #{receipt.id}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800" style={{ fontWeight: 600 }}>
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                Approved
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Submitted on {receipt.submittedDate}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
              style={{ fontWeight: 500 }}
            >
              <span className="material-symbols-outlined text-[18px]">print</span>
              Print Record
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
              style={{ fontWeight: 500 }}
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              Download
            </button>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full lg:min-h-[600px]">
          {/* Left Column: Receipt Image (5/12 width) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <ReceiptImagePreview imageUrl={receipt.imageUrl} />
          </div>

          {/* Right Column: Details (7/12 width) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <ApprovedReceiptInfo receipt={receipt} />
          </div>
        </div>
      </div>
    </div>
    //   </div>
    // </div>
  );
}
