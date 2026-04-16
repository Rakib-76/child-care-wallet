import React, { useState, useMemo, useEffect } from 'react';
import { UsageHistoryTable } from '../components/daily-usage/UsageHistoryTable';
import { Calendar } from '../components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { DateRange } from 'react-day-picker';

// Get default date range (last 30 days)
const getDefaultDateRange = (): string => {
  const today = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(today.getDate() - 30);
  
  const formatDate = (date: Date): string => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getMonth()]} ${date.getDate().toString().padStart(2, '0')}`;
  };

  const fromStr = formatDate(thirtyDaysAgo);
  const toStr = formatDate(today);
  const year = today.getFullYear();

  return `${fromStr} - ${toStr}, ${year}`;
};

export function UsageHistory() {
  const defaultDateRange = useMemo(() => getDefaultDateRange(), []);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState(defaultDateRange);
  const [selectedService, setSelectedService] = useState('');
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  
  // Parse date range string to DateRange object
  const parseDateRangeToDates = (dateRangeStr: string): DateRange | undefined => {
    try {
      const parts = dateRangeStr.split(' - ');
      if (parts.length !== 2) return undefined;

      const [startPart, endPart] = parts;
      const endMatch = endPart.match(/(\w+)\s+(\d+),\s+(\d+)/);
      if (!endMatch) return undefined;

      const [, endMonth, endDay, year] = endMatch;
      const startMatch = startPart.match(/(\w+)\s+(\d+)/);
      if (!startMatch) return undefined;

      const [, startMonth, startDay] = startMatch;

      const monthMap: { [key: string]: number } = {
        'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3,
        'May': 4, 'Jun': 5, 'Jul': 6, 'Aug': 7,
        'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dec': 11
      };

      const startDate = new Date(parseInt(year), monthMap[startMonth] || 0, parseInt(startDay));
      const endDate = new Date(parseInt(year), monthMap[endMonth] || 0, parseInt(endDay));

      return { from: startDate, to: endDate };
    } catch (e) {
      return undefined;
    }
  };

  // Format DateRange to display string
  const formatDateRange = (range: DateRange | undefined): string => {
    if (!range?.from) return defaultDateRange;
    
    const formatDate = (date: Date): string => {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${months[date.getMonth()]} ${date.getDate().toString().padStart(2, '0')}`;
    };

    const fromStr = formatDate(range.from);
    const toStr = range.to ? formatDate(range.to) : fromStr;
    const year = range.from.getFullYear();

    return `${fromStr} - ${toStr}, ${year}`;
  };

  // Initialize date range state from the current dateRange string
  const [dateRangeState, setDateRangeState] = useState<DateRange | undefined>(() => {
    const parsed = parseDateRangeToDates(dateRange);
    if (parsed) return parsed;
    // If parsing fails, use default (last 30 days)
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);
    return { from: thirtyDaysAgo, to: today };
  });

  // Sync dateRangeState when dateRange string changes (e.g., on mount or external changes)
  useEffect(() => {
    const parsed = parseDateRangeToDates(dateRange);
    if (parsed) {
      setDateRangeState(parsed);
    }
  }, [dateRange]);

  // Handle date range selection
  const handleDateRangeSelect = (range: DateRange | undefined) => {
    setDateRangeState(range);
    if (range?.from && range?.to) {
      const formatted = formatDateRange(range);
      setDateRange(formatted);
      setIsCalendarOpen(false);
    } else if (range?.from) {
      // If only start date is selected, keep the calendar open
      setDateRangeState(range);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
        {/* Page Header & Filters */}
        <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl tracking-tight text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                  Usage History
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                  Review past service usage records, filter by date, child, or service.
                </p>
              </div>
            </div>
            
            {/* Filter Controls */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="relative">
                <label className="block text-xs text-slate-500 mb-1" style={{ fontWeight: 500 }}>Search Child</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
                  <input 
                    className="pl-9 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 focus:ring-1 focus:ring-[#137fec] focus:border-[#137fec] w-full shadow-sm" 
                    placeholder="Search by name..." 
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              
              <div className="relative">
                <label className="block text-xs text-slate-500 mb-1" style={{ fontWeight: 500 }}>Date Range</label>
                <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="relative w-full text-left cursor-pointer"
                    >
                      <span 
                        className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px] z-10 pointer-events-none"
                      >calendar_today</span>
                      <input 
                        className="pl-9 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 focus:ring-1 focus:ring-[#137fec] focus:border-[#137fec] w-full shadow-sm cursor-pointer" 
                        placeholder="Select date range..." 
                        type="text"
                        value={dateRange || defaultDateRange}
                        readOnly
                      />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-white dark:bg-[#1e293b]" align="start">
                    <Calendar
                      initialFocus
                      mode="range"
                      defaultMonth={dateRangeState?.from}
                      selected={dateRangeState}
                      onSelect={handleDateRangeSelect}
                      numberOfMonths={2}
                      className="p-3"
                    />
                  </PopoverContent>
                </Popover>
              </div>
              
              <div className="relative">
                <label className="block text-xs text-slate-500 mb-1" style={{ fontWeight: 500 }}>Service</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">medical_services</span>
                  <select 
                    className="pl-9 pr-10 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 focus:ring-1 focus:ring-[#137fec] focus:border-[#137fec] w-full shadow-sm appearance-none"
                    value={selectedService}
                    onChange={(e) => setSelectedService(e.target.value)}
                  >
                    <option value="">All Services</option>
                    <option value="lunch">Lunch Service</option>
                    <option value="bus">School Bus</option>
                    <option value="aftercare">Aftercare</option>
                    <option value="enrichment">Enrichment</option>
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px] pointer-events-none">expand_more</span>
                </div>
              </div>
              
              <div className="relative flex items-end">
                <button className="w-full py-2 px-4 bg-[#137fec] hover:bg-[#0f6bd0] text-white rounded-lg text-sm transition-colors shadow-sm flex items-center justify-center gap-2" style={{ fontWeight: 500 }}>
                  <span className="material-symbols-outlined text-[18px]">filter_list</span>
                  Apply Filters
                </button>
              </div>
            </div>
        </div>
        
        {/* Usage History Table */}
        <UsageHistoryTable searchQuery={searchQuery} service={selectedService} dateRange={dateRange} />
      </div>
    </div>
  );
}
