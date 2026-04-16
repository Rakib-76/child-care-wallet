import React from 'react';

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
  reason?: string;
  [key: string]: any;
}

interface RejectedTableProps {
  onViewDetail?: (receipt: Receipt) => void;
  viewMode?: 'list' | 'grid';
  receipts?: Receipt[];
}

export function RejectedTable({ onViewDetail, viewMode = 'list', receipts = [] }: RejectedTableProps) {
  const getAllocationClasses = (color: string) => {
    const colors = {
      purple: 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800',
      blue: 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800',
      emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  // No results message
  if (receipts.length === 0) {
    return (
      <div className="p-12 text-center">
        <div className="flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-slate-300 dark:text-slate-700 text-[64px]">
            receipt_long
          </span>
          <h3 className="text-lg text-slate-700 dark:text-slate-300" style={{ fontWeight: 600 }}>
            No Receipts Found
          </h3>
          <p className="text-sm text-slate-500">
            Try adjusting your filters or search query
          </p>
        </div>
      </div>
    );
  }

  // Grid View
  if (viewMode === 'grid') {
    return (
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {receipts.map((receipt) => (
          <div 
            key={receipt.id} 
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 hover:border-[#2563eb] hover:shadow-md transition-all cursor-pointer group"
            onClick={() => onViewDetail && onViewDetail(receipt)}
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <span className="font-mono text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded" style={{ fontWeight: 500 }}>
                #{receipt.receipt_code}
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50" style={{ fontWeight: 500 }}>
                <span className="material-symbols-outlined text-[14px] mr-1">cancel</span>
                Rejected
              </span>
            </div>

            {/* Parent & Child */}
            <div className="mb-3">
              <p className="text-slate-900 dark:text-white text-sm mb-1 group-hover:text-[#2563eb] transition-colors" style={{ fontWeight: 600 }}>
                {receipt.displayParent}
              </p>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <span className="material-symbols-outlined text-[12px]">child_care</span>
                {receipt.displayChild}
              </p>
            </div>

            {/* Amount */}
            <div className="mb-3">
              <p className="text-2xl text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                {receipt.amount}
              </p>
            </div>

            {/* Reason */}
            {receipt.reason && (
              <div className="mb-3">
                <p className="text-xs text-red-600 dark:text-red-400 line-clamp-2">
                  {receipt.reason}
                </p>
              </div>
            )}

            {/* Date & Allocation */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-col">
                <span className="text-xs text-slate-500">Date</span>
                <span className="text-xs text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                  {receipt.date}
                </span>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs border ${getAllocationClasses(receipt.allocationColor)}`} style={{ fontWeight: 500 }}>
                {receipt.allocation}
              </span>
            </div>

            {/* View Button */}
            <button 
              className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-[#2563eb] hover:text-white dark:hover:bg-[#2563eb] transition-colors text-sm"
              style={{ fontWeight: 500 }}
            >
              <span className="material-symbols-outlined text-[18px]">visibility</span>
              View Details
            </button>
          </div>
        ))}
      </div>
    );
  }

  // List View (Table)
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-sm whitespace-nowrap">
        <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
          <tr>
            <th className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider" style={{ fontWeight: 600 }}>
              Receipt ID
            </th>
            <th className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider" style={{ fontWeight: 600 }}>
              Parent & Child
            </th>
            <th className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider" style={{ fontWeight: 600 }}>
              Submitted
            </th>
            <th className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider" style={{ fontWeight: 600 }}>
              Amount
            </th>
            <th className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider" style={{ fontWeight: 600 }}>
              Allocation
            </th>
            <th className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider" style={{ fontWeight: 600 }}>
              Status
            </th>
            <th className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider text-right" style={{ fontWeight: 600 }}>
              Action
            </th>
          </tr>
        </thead>
        
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
          {receipts.map((receipt) => (
            <tr 
              key={receipt.id} 
              className="table-row-hover transition-colors group cursor-pointer"
              onClick={() => onViewDetail && onViewDetail(receipt)}
            >
              <td className="px-6 py-4">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewDetail && onViewDetail(receipt);
                  }}
                  className="font-mono text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-[#2563eb] transition-colors cursor-pointer"
                  style={{ fontWeight: 500 }}
                >
                  #{receipt.receipt_code}
                </button>
              </td>
              
              <td className="px-6 py-4">
                <div className="flex flex-col">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewDetail && onViewDetail(receipt);
                    }}
                    className="text-slate-900 dark:text-white text-sm text-left hover:text-[#2563eb] dark:hover:text-[#60a5fa] transition-colors"
                    style={{ fontWeight: 500 }}
                  >
                    {receipt.displayParent}
                  </button>
                  <span className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <span className="material-symbols-outlined text-[12px]">child_care</span>
                    {receipt.displayChild}
                  </span>
                </div>
              </td>
              
              <td className="px-6 py-4">
                <div className="flex flex-col">
                  <span className="text-sm text-slate-700 dark:text-slate-300">
                    {receipt.date}
                  </span>
                  <span className="text-xs text-slate-400">
                    {receipt.time}
                  </span>
                </div>
              </td>
              
              <td className="px-6 py-4">
                <span className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                  {receipt.amount}
                </span>
              </td>
              
              <td className="px-6 py-4">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${getAllocationClasses(receipt.allocationColor)}`} style={{ fontWeight: 500 }}>
                  {receipt.allocation}
                </span>
              </td>
              
              <td className="px-6 py-4">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50" style={{ fontWeight: 500 }}>
                  <span className="material-symbols-outlined text-[14px] mr-1">cancel</span>
                  Rejected
                </span>
              </td>
              
              <td className="px-6 py-4 text-right">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewDetail && onViewDetail(receipt);
                  }}
                  className="text-slate-400 hover:text-[#2563eb] transition-colors p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
                >
                  <span className="material-symbols-outlined text-[20px]">visibility</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
