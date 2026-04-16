import React from 'react';
import { ReportCards } from '../components/reports/ReportCards';
import { RecentExports } from '../components/reports/RecentExports';

export function Reports() {
  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl tracking-tight text-slate-900 dark:text-white" style={{ fontFamily: 'Lexend, sans-serif', fontWeight: 700 }}>
                  Reports &amp; Analytics
                </h2>
                <p className="text-base text-slate-500 dark:text-slate-400 mt-2 max-w-2xl">
                  Generate and download CSV reports for operational data, usage logs, and financial summaries.
                </p>
              </div>
              
              <div className="hidden md:block">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-100 dark:border-blue-800" style={{ fontWeight: 500 }}>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                  </span>
                  System Healthy
                </span>
              </div>
            </div>
            
        {/* Report Cards */}
        <ReportCards />
        
        {/* Recent Exports */}
        <RecentExports />
      </div>
    </div>
  );
}