import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChildBalancesTable } from '../components/children/ChildBalancesTable';

export function ChildBalances() {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative bg-white dark:bg-[#0f151b]">
        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#f6f7f8] dark:bg-[#101922]">
          <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
            {/* Page Title */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl tracking-tight text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                  Child Balances
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Monitor days remaining and balance status per service.
                </p>
              </div>
              
              <div className="flex gap-3">
                <button className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700 transition-all" style={{ fontWeight: 500 }}>
                  <span className="material-symbols-outlined text-[20px]">download</span>
                  Export Report
                </button>
              </div>
            </div>
            
            {/* Main Content Card */}
            <ChildBalancesTable />
          </div>
        </div>
    </div>
  );
}
