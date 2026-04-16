import React from 'react';

interface ApprovedReceiptInfoProps {
  receipt: any;
}

export function ApprovedReceiptInfo({ receipt }: ApprovedReceiptInfoProps) {
  // Provide default values to prevent errors
  // Parse amounts - handle both string "$450.00" and number formats
  let approvedAmount = receipt?.approvedAmount ?? 0;
  if (typeof approvedAmount === 'string') {
    approvedAmount = parseFloat(approvedAmount.replace('$', '').replace(',', '')) || 0;
  }
  
  let originalAmount = receipt?.originalAmount ?? 0;
  if (typeof originalAmount === 'string') {
    originalAmount = parseFloat(originalAmount.replace('$', '').replace(',', '')) || 0;
  }
  
  // If originalAmount is not provided, use the receipt amount
  if (originalAmount === 0 && receipt?.amount) {
    let tempAmount = receipt.amount;
    if (typeof tempAmount === 'string') {
      originalAmount = parseFloat(tempAmount.replace('$', '').replace(',', '')) || 0;
    } else {
      originalAmount = tempAmount;
    }
  }
  
  // If approvedAmount is not provided, use the receipt amount or originalAmount
  if (approvedAmount === 0) {
    if (receipt?.amount) {
      let tempAmount = receipt.amount;
      if (typeof tempAmount === 'string') {
        approvedAmount = parseFloat(tempAmount.replace('$', '').replace(',', '')) || 0;
      } else {
        approvedAmount = tempAmount;
      }
    } else {
      approvedAmount = originalAmount;
    }
  }
  
  const transactionDate = receipt?.transactionDate ?? 'N/A';
  const vendor = receipt?.vendor ?? 'N/A';
  const paymentMethod = receipt?.paymentMethod ?? 'N/A';
  const category = receipt?.category ?? 'N/A';
  
  // Fix allocation - ensure it's always an array
  let allocation = receipt?.fundAllocation ?? receipt?.allocation ?? [];
  // If allocation is a string, convert it to an empty array
  if (typeof allocation === 'string') {
    allocation = [];
  }
  // Ensure it's an array
  if (!Array.isArray(allocation)) {
    allocation = [];
  }
  
  const parent = receipt?.parent ?? { initials: 'NA', name: 'N/A', role: 'N/A' };
  const child = receipt?.child ?? { initials: 'NA', name: 'N/A', grade: 'N/A', room: 'N/A' };
  const auditTrail = receipt?.auditTrail ?? [];
  
  return (
    <>
      {/* Financial Summary Card */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex flex-col">
            <span className="text-sm text-slate-500 mb-1" style={{ fontWeight: 500 }}>
              Approved Amount
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl text-slate-900 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
                ${approvedAmount.toFixed(2)}
              </span>
              {originalAmount !== approvedAmount && (
                <span className="text-sm text-slate-400 line-through decoration-slate-400" style={{ fontWeight: 500 }}>
                  ${originalAmount.toFixed(2)}
                </span>
              )}
            </div>
          </div>
          
          <div className="flex flex-col sm:items-end">
            <span className="text-sm text-slate-500 mb-1" style={{ fontWeight: 500 }}>
              Transaction Date
            </span>
            <span className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
              {transactionDate}
            </span>
          </div>
        </div>
        
        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-3 gap-6">
          <div>
            <span className="block text-xs text-slate-500 uppercase tracking-wide mb-1" style={{ fontWeight: 500 }}>
              Vendor
            </span>
            <span className="block text-sm text-slate-900 dark:text-white truncate" style={{ fontWeight: 600 }}>
              {vendor}
            </span>
          </div>
          
          <div>
            <span className="block text-xs text-slate-500 uppercase tracking-wide mb-1" style={{ fontWeight: 500 }}>
              Payment Method
            </span>
            <span className="block text-sm text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
              {paymentMethod}
            </span>
          </div>
          
          <div>
            <span className="block text-xs text-slate-500 uppercase tracking-wide mb-1" style={{ fontWeight: 500 }}>
              Category
            </span>
            <span className="block text-sm text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
              {category}
            </span>
          </div>
        </div>
      </div>
      
      {/* User Info & Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Parent & Child Info */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
          <h3 className="text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2" style={{ fontWeight: 700 }}>
            <span className="material-symbols-outlined text-slate-400 text-[20px]">group</span>
            Family Details
          </h3>
          
          <div className="space-y-4">
            {/* Parent */}
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400" style={{ fontWeight: 700 }}>
                {parent.initials}
              </div>
              <div className="flex-1">
                <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                  {parent.name}
                </p>
                <p className="text-xs text-slate-500">{parent.role}</p>
              </div>
              <button className="text-[#137fec] text-xs hover:underline" style={{ fontWeight: 500 }}>
                View Profile
              </button>
            </div>
            
            <div className="w-full h-px bg-slate-100 dark:bg-slate-700"></div>
            
            {/* Child */}
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-[#137fec]/10 flex items-center justify-center text-[#137fec]" style={{ fontWeight: 700 }}>
                {child.initials}
              </div>
              <div className="flex-1">
                <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                  {child.name}
                </p>
                <p className="text-xs text-slate-500">
                  {child.grade} • {child.room}
                </p>
              </div>
              <button className="text-[#137fec] text-xs hover:underline" style={{ fontWeight: 500 }}>
                View Balance
              </button>
            </div>
          </div>
        </div>
        
        {/* Allocation Breakdown */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
          <h3 className="text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2" style={{ fontWeight: 700 }}>
            <span className="material-symbols-outlined text-slate-400 text-[20px]">pie_chart</span>
            Fund Allocation
          </h3>
          
          <div className="space-y-3">
            {allocation.map((item: any, index: number) => (
              <div key={index} className="flex justify-between items-center text-sm group">
                <div className="flex items-center gap-2">
                  <span className={`size-2 rounded-full ${
                    item.color === 'blue' ? 'bg-blue-500' : 
                    item.color === 'purple' ? 'bg-purple-500' : 
                    'bg-slate-500'
                  }`}></span>
                  <span className="text-slate-600 dark:text-slate-300">{item.name}</span>
                </div>
                <span className="text-slate-900 dark:text-white tabular-nums" style={{ fontWeight: 600 }}>
                  ${(item.amount ?? 0).toFixed(2)}
                </span>
              </div>
            ))}
            
            {allocation.length > 0 && (
              <>
                <div className="w-full h-px bg-slate-100 dark:bg-slate-700 my-2"></div>
                
                <div className="flex justify-between items-center text-sm" style={{ fontWeight: 700 }}>
                  <span className="text-slate-900 dark:text-white">Total Allocated</span>
                  <span className="text-[#137fec] tabular-nums">
                    ${allocation.reduce((sum: number, item: any) => sum + (item.amount ?? 0), 0).toFixed(2)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      
      {/* Audit & Notes */}
      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
        <h3 className="text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2" style={{ fontWeight: 700 }}>
          <span className="material-symbols-outlined text-slate-400 text-[20px]">verified_user</span>
          Approval Audit Trail
        </h3>
        
        <div className="flex flex-col gap-4">
          {auditTrail.map((event: any, index: number) => (
            <div key={index} className="flex gap-4">
              <div className="flex flex-col items-center gap-1">
                <div className={`size-2 rounded-full ${
                  event.status === 'completed' ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                }`}></div>
                {index < auditTrail.length - 1 && (
                  <div className="w-0.5 h-full bg-slate-200 dark:bg-slate-700"></div>
                )}
              </div>
              
              <div className={index < auditTrail.length - 1 ? 'pb-2' : ''}>
                <p className={`text-sm ${
                  event.status === 'completed' 
                    ? 'text-slate-900 dark:text-white font-medium' 
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}>
                  {event.action}
                </p>
                <p className="text-xs text-slate-500 mb-2">
                  {event.date} by <span className="text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                    {event.user}
                  </span>
                </p>
                
                {event.note && (
                  <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-400 italic">
                    "{event.note}"
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}