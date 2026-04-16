import React from 'react';
import { AuditLogFilters } from '../components/audit/AuditLogFilters';
import { AuditLogTable } from '../components/audit/AuditLogTable';

export function AuditLogs() {

  const handleExport = () => {
    console.log('Exporting audit logs...');
  };

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-3xl tracking-tight text-slate-900 dark:text-white" style={{ fontFamily: 'Lexend, sans-serif', fontWeight: 700 }}>
                  Audit Logs
                </h2>
                <p className="text-slate-500 text-sm mt-1.5 max-w-2xl">
                  Monitor and review the complete history of administrative actions, access attempts, and system modifications.
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                <button 
                  onClick={handleExport}
                  className="flex items-center gap-2 bg-[#137fec] hover:bg-[#0b66c3] text-white shadow-md shadow-[#137fec]/20 px-5 py-2.5 rounded-lg text-sm transition-all transform active:scale-95"
                  style={{ fontWeight: 500 }}
                >
                  <span className="material-symbols-outlined text-[20px]">download</span>
                  Export Log
                </button>
              </div>
            </div>
            
        {/* Filters */}
        <AuditLogFilters />
        
        {/* Audit Log Table */}
        <AuditLogTable />
      </div>
    </div>
  );
}
