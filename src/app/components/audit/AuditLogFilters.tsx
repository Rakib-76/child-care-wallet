import React, { useState } from 'react';

export function AuditLogFilters() {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div className="bg-white dark:bg-[#1e293b] p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col lg:flex-row items-center justify-between">
      {/* Search Bar */}
      <div className="w-full lg:w-auto p-2 flex-grow">
        <div className="relative group">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#137fec] transition-colors text-[20px]">
            search
          </span>
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full lg:w-96 pl-10 pr-4 py-2.5 rounded-lg border-none bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-0 placeholder-slate-400 transition-all dark:text-white"
            placeholder="Search by admin, child name, or receipt ID..."
          />
        </div>
      </div>
      
      {/* Filter Buttons */}
      <div className="flex items-center gap-2 w-full lg:w-auto p-2 border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-700">
        {/* Filter Actions */}
        <div className="flex-1 lg:flex-none">
          <button className="flex w-full items-center justify-between lg:justify-start gap-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2.5 rounded-lg transition-colors group" style={{ fontWeight: 500 }}>
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-slate-400 group-hover:text-[#137fec] transition-colors">
                filter_list
              </span>
              <span>Filter Actions</span>
            </span>
            <span className="material-symbols-outlined text-[18px] text-slate-400">arrow_drop_down</span>
          </button>
        </div>
        
        {/* Divider */}
        <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 hidden lg:block"></div>
        
        {/* Date Filter */}
        <div className="flex-1 lg:flex-none">
          <button className="flex w-full items-center justify-between lg:justify-start gap-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2.5 rounded-lg transition-colors group" style={{ fontWeight: 500 }}>
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-slate-400 group-hover:text-[#137fec] transition-colors">
                calendar_month
              </span>
              <span>Oct 2023</span>
            </span>
            <span className="material-symbols-outlined text-[18px] text-slate-400">arrow_drop_down</span>
          </button>
        </div>
      </div>
    </div>
  );
}
