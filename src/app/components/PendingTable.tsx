import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../utils/api';

interface ApiReceipt {
  id: string;
  receipt_code: string;
  child_id: string;
  child_name?: string;
  child_profile_image?: string;
  profile_image?: string;
  description?: string;
  receipt_image?: string;
  total_amount: string;
  status: string;
  created_at: string;
  uploaded_by?: string;
  [key: string]: any;
}

interface ApiReceiptsResponse {
  success: boolean;
  total?: number;
  data?: ApiReceipt[];
}

export function PendingTable() {
  const navigate = useNavigate();
  const [pendingReceipts, setPendingReceipts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Generate initials from name
  const generateInitials = (name: string): string => {
    if (!name) return 'NA';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Get color by index
  const getColorByIndex = (index: number): string => {
    const colors = [
      'bg-indigo-100 text-indigo-600',
      'bg-pink-100 text-pink-600',
      'bg-blue-100 text-blue-600',
      'bg-purple-100 text-purple-600'
    ];
    return colors[index % colors.length];
  };

  // Format date from API
  const formatDate = (dateString: string): { date: string; time: string } => {
    try {
      const date = new Date(dateString);
      const dateStr = date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric'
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

  // Get file icon based on file extension
  const getFileIcon = (fileName: string): { icon: string; color: string } => {
    if (!fileName) return { icon: 'image', color: 'text-slate-400' };
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') {
      return { icon: 'picture_as_pdf', color: 'text-red-400' };
    }
    return { icon: 'image', color: 'text-slate-400' };
  };

  // Fetch pending receipts
  const fetchPendingReceipts = useCallback(async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return;
      }

      // Fetch pending receipts
      const response = await apiClient.get<ApiReceiptsResponse>('/receipts/pending');
      
      if (response.data.success === true && Array.isArray(response.data.data)) {
        // Fetch children to get profile images
        let childrenMap = new Map<string, any>();
        try {
          const childrenResponse = await apiClient.get<{ success: boolean; data?: any[] }>('/admin/children');
          if (childrenResponse.data.success === true && Array.isArray(childrenResponse.data.data)) {
            childrenResponse.data.data.forEach((child: any) => {
              const childId = String(child.child_id || child.id || '');
              if (childId) {
                childrenMap.set(childId, child);
              }
            });
          }
        } catch (err) {
          console.warn('Failed to fetch children for profile images:', err);
        }

        // Transform API data to UI format (limit to 4 for dashboard)
        const transformed = response.data.data.slice(0, 4).map((receipt, index) => {
          const { date, time } = formatDate(receipt.created_at);
          const fileName = receipt.receipt_image?.split('/').pop() || receipt.receipt_code || 'receipt.jpg';
          const fileIcon = getFileIcon(fileName);
          const childName = receipt.child_name || 'N/A';
          const grade = receipt.grade || receipt.class || 'N/A';
          
          // Try to get profile image from receipt first, then from children map
          const childId = String(receipt.child_id || '');
          const childData = childrenMap.get(childId);
          const profileImage = receipt.child_profile_image 
            || receipt.profile_image 
            || receipt.child?.profile_image 
            || childData?.profile_image 
            || null;
          
          return {
            id: receipt.id,
            name: childName,
            initials: generateInitials(childName),
            initialsColor: getColorByIndex(index),
            class: grade,
            file: fileName.length > 15 ? fileName.substring(0, 12) + '...' : fileName,
            fileIcon: fileIcon.icon,
            fileIconColor: fileIcon.color,
            amount: `$${parseFloat(receipt.total_amount || '0').toFixed(2)}`,
            date: date,
            time: time,
            profile_image: profileImage
          };
        });
        setPendingReceipts(transformed);
      }
    } catch (err: any) {
      console.error('Error fetching pending receipts:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingReceipts();
  }, [fetchPendingReceipts]);

  return (
    <div className="lg:col-span-2 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-slate-800 dark:text-slate-200 flex items-center gap-2.5 text-base" style={{ fontWeight: 700 }}>
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500"></span>
          </span>
          Pending Reviews
        </h3>
        <button 
          onClick={() => navigate('/receipts')}
          className="text-xs text-[#2563eb] hover:text-[#1d4ed8] transition-colors flex items-center gap-1 group" 
          style={{ fontWeight: 600 }}
        >
          View all pending
          <span className="material-symbols-outlined text-[14px] group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
        </button>
      </div>
      
      <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Desktop table view */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-[11px] uppercase text-slate-500 border-b border-slate-100 dark:border-slate-700" style={{ fontWeight: 700 }}>
              <tr>
                <th className="px-6 py-4">Child Name</th>
                <th className="px-6 py-4">Attachment</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Submitted</th>
                <th className="px-6 py-4 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <span className="material-symbols-outlined text-[32px] text-slate-400 animate-spin">sync</span>
                      <p className="text-sm text-slate-500">Loading pending receipts...</p>
                    </div>
                  </td>
                </tr>
              ) : pendingReceipts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <p className="text-sm text-slate-500">No pending receipts</p>
                  </td>
                </tr>
              ) : (
                pendingReceipts.map((receipt, index) => (
                <tr key={index} className="group hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {(() => {
                        const imageUrl = receipt.profile_image;
                        if (imageUrl) {
                          return (
                            <div className="relative">
                              <img 
                                src={imageUrl} 
                                alt={receipt.name}
                                className="h-8 w-8 rounded-full object-cover ring-2 ring-slate-200 dark:ring-slate-700"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  const fallback = target.nextElementSibling as HTMLElement;
                                  if (fallback) {
                                    fallback.style.display = 'flex';
                                  }
                                }}
                              />
                              <div 
                                className={`h-8 w-8 rounded-full flex items-center justify-center text-xs ${receipt.initialsColor} absolute top-0 left-0`}
                                style={{ 
                                  fontWeight: 700,
                                  display: 'none'
                                }}
                              >
                                {receipt.initials}
                              </div>
                            </div>
                          );
                        }
                        return (
                          <div className={`h-8 w-8 rounded-full ${receipt.initialsColor} flex items-center justify-center text-xs`} style={{ fontWeight: 700 }}>
                            {receipt.initials}
                          </div>
                        );
                      })()}
                      <div>
                        <div className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                          {receipt.name}
                        </div>
                        <div className="text-[11px] text-slate-400" style={{ fontWeight: 500 }}>
                          {receipt.class}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 px-2.5 py-1.5 rounded-md border border-slate-100 dark:border-slate-700 w-fit">
                      <span className={`material-symbols-outlined text-[16px] ${receipt.fileIconColor}`}>{receipt.fileIcon}</span>
                      <span className="text-xs truncate max-w-[80px]" style={{ fontWeight: 500 }}>{receipt.file}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                    {receipt.amount}
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-xs" style={{ fontWeight: 500 }}>
                    <span className="block">{receipt.date}</span>
                    <span className="text-[10px] text-slate-400">{receipt.time}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                      <button 
                        className="h-8 w-8 flex items-center justify-center text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 border border-transparent hover:border-green-100 rounded-lg transition-all" 
                        title="Approve"
                      >
                        <span className="material-symbols-outlined text-[18px]">check</span>
                      </button>
                      <button 
                        className="h-8 w-8 flex items-center justify-center text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 border border-transparent hover:border-red-100 rounded-lg transition-all" 
                        title="Reject"
                      >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                      </button>
                    </div>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Mobile card view */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700">
          {isLoading ? (
            <div className="p-12 text-center">
              <span className="material-symbols-outlined text-[32px] text-slate-400 animate-spin mb-3 block">sync</span>
              <p className="text-sm text-slate-500">Loading pending receipts...</p>
            </div>
          ) : pendingReceipts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm text-slate-500">No pending receipts</p>
            </div>
          ) : (
            pendingReceipts.map((receipt, index) => (
            <div key={index} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
              <div className="flex items-start gap-3 mb-3">
                {(() => {
                  const imageUrl = receipt.profile_image;
                  if (imageUrl) {
                    return (
                      <div className="relative flex-shrink-0">
                        <img 
                          src={imageUrl} 
                          alt={receipt.name}
                          className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-200 dark:ring-slate-700"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const fallback = target.nextElementSibling as HTMLElement;
                            if (fallback) {
                              fallback.style.display = 'flex';
                            }
                          }}
                        />
                        <div 
                          className={`h-10 w-10 rounded-full flex items-center justify-center text-sm ${receipt.initialsColor} absolute top-0 left-0`}
                          style={{ 
                            fontWeight: 700,
                            display: 'none'
                          }}
                        >
                          {receipt.initials}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div className={`h-10 w-10 rounded-full ${receipt.initialsColor} flex items-center justify-center text-sm flex-shrink-0`} style={{ fontWeight: 700 }}>
                      {receipt.initials}
                    </div>
                  );
                })()}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <div>
                      <div className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                        {receipt.name}
                      </div>
                      <div className="text-xs text-slate-400">{receipt.class}</div>
                    </div>
                    <div className="font-mono text-slate-700 dark:text-slate-300" style={{ fontWeight: 600 }}>
                      {receipt.amount}
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 text-sm mb-3 ml-1">
                <span className={`material-symbols-outlined text-[16px] ${receipt.fileIconColor}`}>{receipt.fileIcon}</span>
                <span className="truncate text-xs" style={{ fontWeight: 500 }}>{receipt.file}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-xs" style={{ fontWeight: 500 }}>
                  {receipt.date} • {receipt.time}
                </span>
                <div className="flex gap-2">
                  <button 
                    onClick={() => navigate(`/receipt-detail/${receipt.id}`)}
                    className="h-8 w-8 flex items-center justify-center text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 border border-transparent hover:border-green-100 rounded-lg transition-all" 
                    title="View/Approve"
                  >
                    <span className="material-symbols-outlined text-[18px]">check</span>
                  </button>
                  <button 
                    onClick={() => navigate(`/receipt-detail/${receipt.id}`)}
                    className="h-8 w-8 flex items-center justify-center text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 border border-transparent hover:border-red-100 rounded-lg transition-all" 
                    title="View/Reject"
                  >
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                </div>
              </div>
            </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
