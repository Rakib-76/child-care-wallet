import React from 'react';

interface ReceiptsPageTitleProps {
  pendingCount?: number;
  totalValue?: number;
}

export function ReceiptsPageTitle({ pendingCount = 0, totalValue = 0 }: ReceiptsPageTitleProps) {
  // Format total value as currency
  const formattedTotalValue = totalValue.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });

  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl tracking-tight text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
          Pending Receipts
        </h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
          Review and approve submissions pending administrative action.
        </p>
      </div>
      
      <div className="flex gap-3">
        <div className="bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800 px-4 py-2 rounded-lg shadow-sm flex flex-col items-center justify-center min-w-[100px]">
          <span className="text-xs text-slate-500 uppercase tracking-wide" style={{ fontWeight: 500 }}>
            Pending
          </span>
          <span className="text-xl text-amber-600 dark:text-amber-400" style={{ fontWeight: 700 }}>
            {pendingCount}
          </span>
        </div>
        
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-lg shadow-sm flex flex-col items-center justify-center min-w-[100px]">
          <span className="text-xs text-slate-500 uppercase tracking-wide" style={{ fontWeight: 500 }}>
            Total Value
          </span>
          <span className="text-xl text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
            {formattedTotalValue}
          </span>
        </div>
      </div>
    </div>
  );
}
