import React from 'react';

interface ReceiptsFiltersProps {
  viewMode: 'list' | 'grid';
  onViewModeChange: (mode: 'list' | 'grid') => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedChild: string;
  onChildChange: (child: string) => void;
  dateFilter: string;
  onDateFilterChange: (filter: string) => void;
  childrenList: string[];
}

export function ReceiptsFilters({ 
  viewMode, 
  onViewModeChange, 
  searchQuery, 
  onSearchChange, 
  selectedChild, 
  onChildChange, 
  dateFilter, 
  onDateFilterChange,
  childrenList 
}: ReceiptsFiltersProps) {
  return (
    <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center bg-white dark:bg-slate-900 rounded-t-xl">
      <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto flex-1">
        {/* Search Input */}
        <div className="relative w-full sm:w-72 group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="material-symbols-outlined text-slate-400 text-[20px] group-focus-within:text-[#2563eb] transition-colors">
              search
            </span>
          </div>
          <input 
            className="block w-full pl-10 pr-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg leading-5 bg-slate-50 dark:bg-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#2563eb] focus:border-[#2563eb] sm:text-sm transition-all" 
            placeholder="Search by Receipt ID, Parent Name..."
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        
        {/* Filter Dropdowns */}
        <div className="flex gap-3">
          <div className="relative">
            <select className="appearance-none block w-full pl-3 pr-10 py-2 border border-slate-200 dark:border-slate-700 rounded-lg leading-5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#2563eb] focus:border-[#2563eb] sm:text-sm cursor-pointer hover:bg-slate-50 transition-colors"
              value={selectedChild}
              onChange={(e) => onChildChange(e.target.value)}
            >
              <option>All Children</option>
              {childrenList?.map(child => <option key={child}>{child}</option>)}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
              <span className="material-symbols-outlined text-[18px]">expand_more</span>
            </div>
          </div>
          
          <div className="relative">
            <select className="appearance-none block w-full pl-3 pr-10 py-2 border border-slate-200 dark:border-slate-700 rounded-lg leading-5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#2563eb] focus:border-[#2563eb] sm:text-sm cursor-pointer hover:bg-slate-50 transition-colors"
              value={dateFilter}
              onChange={(e) => onDateFilterChange(e.target.value)}
            >
              <option>All Time</option>
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
              <option>This Month</option>
              <option>Last Month</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
              <span className="material-symbols-outlined text-[18px]">calendar_today</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* View Toggle and Filter Button */}
      <div className="flex items-center gap-2 w-full xl:w-auto justify-between xl:justify-end border-t xl:border-t-0 border-slate-100 pt-3 xl:pt-0">
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
          <button 
            className={`px-3 py-1.5 text-xs rounded-md transition-all ${
              viewMode === 'list'
                ? 'shadow-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white ring-1 ring-black/5 dark:ring-white/10'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
            style={{ fontWeight: viewMode === 'list' ? 600 : 500 }}
            onClick={() => onViewModeChange('list')}
          >
            List View
          </button>
          <button 
            className={`px-3 py-1.5 text-xs rounded-md transition-all ${
              viewMode === 'grid'
                ? 'shadow-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white ring-1 ring-black/5 dark:ring-white/10'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
            style={{ fontWeight: viewMode === 'grid' ? 600 : 500 }}
            onClick={() => onViewModeChange('grid')}
          >
            Grid
          </button>
        </div>
        
        <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1 hidden xl:block"></div>
      </div>
    </div>
  );
}