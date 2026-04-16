import React from 'react';

interface RejectedReceiptInfoProps {
  receipt: any;
}

export function RejectedReceiptInfo({ receipt }: RejectedReceiptInfoProps) {
  // Provide default values to prevent errors
  // Parse amount - handle both string "$195.00" and number formats
  let amount = receipt?.amount ?? 0;
  if (typeof amount === 'string') {
    // Remove $ and convert to number
    amount = parseFloat(amount.replace('$', '').replace(',', '')) || 0;
  }
  
  // Handle rejection reason from API (reject_reason) or UI format (rejectionReason)
  const rejectionReason = receipt?.rejectionReason || receipt?.reject_reason || 'No reason provided';
  // Capitalize first letter if it's a simple reason like "duplicate"
  const formattedRejectionReason = rejectionReason && rejectionReason !== 'No reason provided'
    ? rejectionReason.charAt(0).toUpperCase() + rejectionReason.slice(1)
    : rejectionReason;
  const rejectedDate = receipt?.rejectedDate ?? 'N/A';
  const rejectedBy = receipt?.rejectedBy ?? 'N/A';
  const transactionId = receipt?.transactionId ?? 'N/A';
  const parent = receipt?.parent ?? { initials: 'NA', name: 'N/A', email: 'N/A' };
  const child = receipt?.child ?? { name: 'N/A', ageGroup: 'N/A' };
  const transactionDate = receipt?.transactionDate ?? 'N/A';
  const vendor = receipt?.vendor ?? 'N/A';
  const historyLog = receipt?.historyLog ?? [];

  return (
    <>
      {/* Rejection Alert Card */}
      <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-xl p-5 flex flex-col sm:flex-row gap-4">
        <div className="flex-none p-2 bg-red-100 dark:bg-red-900/30 rounded-full h-fit text-red-600 dark:text-red-400">
          <span className="material-symbols-outlined text-2xl">report_problem</span>
        </div>
        <div className="flex-1">
          <h3 className="text-red-800 dark:text-red-300 mb-1" style={{ fontWeight: 600 }}>
            Reason for Rejection
          </h3>
          <p className="text-red-700 dark:text-red-200/80 text-sm leading-relaxed mb-3">
            {formattedRejectionReason}
          </p>
          <div className="flex items-center gap-2 text-xs text-red-600/70 dark:text-red-400/70" style={{ fontWeight: 500 }}>
            <span className="material-symbols-outlined text-[14px]">schedule</span>
            <span>Rejected on {rejectedDate} by {rejectedBy}</span>
          </div>
        </div>
      </div>

      {/* Transaction Details Card */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
          <h3 className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
            Transaction Details
          </h3>
          <span className="text-xs font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
            ID: {transactionId}
          </span>
        </div>
        
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-y-8 gap-x-12">
          {/* Parent Name */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>
              Parent Name
            </label>
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs text-slate-600 dark:text-slate-300" style={{ fontWeight: 700 }}>
                {parent.initials}
              </div>
              <div>
                <p className="text-base text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                  {parent.name}
                </p>
                <p className="text-xs text-slate-500">{parent.email}</p>
              </div>
            </div>
          </div>

          {/* Child Name */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>
              Child Name
            </label>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-slate-400 text-lg">face</span>
              <p className="text-base text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                {child.name}
              </p>
              <span className="px-2 py-0.5 rounded text-[10px] bg-blue-50 text-blue-600 border border-blue-100 ml-2" style={{ fontWeight: 700 }}>
                {child.ageGroup}
              </span>
            </div>
          </div>

          {/* Transaction Date */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>
              Transaction Date
            </label>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-slate-400 text-lg">calendar_today</span>
              <p className="text-base text-slate-900 dark:text-white">{transactionDate}</p>
            </div>
          </div>

          {/* Vendor / Service */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>
              Vendor / Service
            </label>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-slate-400 text-lg">storefront</span>
              <p className="text-base text-slate-900 dark:text-white">{vendor}</p>
            </div>
          </div>

          {/* Submitted Amount - Highlighted */}
          <div className="md:col-span-2 pt-4 border-t border-dashed border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-100 dark:border-slate-700">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-slate-500 uppercase tracking-wide" style={{ fontWeight: 600 }}>
                  Submitted Amount
                </label>
                <p className="text-sm text-slate-500">Original claim value</p>
              </div>
              <p className="text-3xl text-slate-900 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
                ${amount.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* History Log / Timeline */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700">
          <h3 className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
            History Log
          </h3>
        </div>
        
        <div className="p-6">
          <div className="relative pl-4 border-l-2 border-slate-200 dark:border-slate-700 space-y-8">
            {historyLog.map((event: any, index: number) => (
              <div key={index} className="relative">
                {/* Timeline Dot */}
                <div className={`absolute -left-[21px] top-0 ${
                  event.status === 'rejected' 
                    ? 'size-4 -top-1 -left-[23px] bg-red-500 border-4' 
                    : 'size-3 bg-slate-300 border-2'
                } rounded-full border-white dark:border-slate-800 ${
                  event.status === 'rejected' ? 'shadow-sm' : ''
                }`}></div>
                
                <div className="flex flex-col gap-1">
                  <p className={`text-sm ${
                    event.status === 'rejected' 
                      ? 'text-red-600 dark:text-red-400 font-bold' 
                      : 'text-slate-900 dark:text-white font-medium'
                  }`}>
                    {event.event}
                  </p>
                  <p className="text-xs text-slate-500">
                    {event.date} • {event.details}
                  </p>
                  
                  {event.note && (
                    <div className="mt-2 text-xs bg-slate-50 dark:bg-slate-800 p-2 rounded text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                      Note: {event.note}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}