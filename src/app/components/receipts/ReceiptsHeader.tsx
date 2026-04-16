import React from 'react';

export function ReceiptsHeader() {
  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 lg:px-6 z-10 shadow-sm">
      <div className="flex items-center gap-3">
        
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <span className="material-symbols-outlined text-[18px] text-slate-400">home</span>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="hover:text-slate-900 transition-colors cursor-pointer">Receipts</span>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs tracking-wide uppercase" style={{ fontWeight: 600 }}>
            Pending
          </span>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        <div className="relative">
          <button className="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
            <span className="material-symbols-outlined text-[20px]">notifications</span>
          </button>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900"></span>
        </div>
        <button className="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
          <span className="material-symbols-outlined text-[20px]">help</span>
        </button>
      </div>
    </header>
  );
}
