import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminUsersTable } from '../components/settings/AdminUsersTable';
import { RolePermissions } from '../components/settings/RolePermissions';
import { SystemAccess } from '../components/settings/SystemAccess';

export function Settings() {
  const navigate = useNavigate();

  const handleExportLogs = () => {
    console.log('Exporting logs...');
  };

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl tracking-tight text-slate-900 dark:text-white" style={{ fontFamily: 'Lexend, sans-serif', fontWeight: 700 }}>
                  Settings &amp; Admin Management
                </h2>
                <p className="text-slate-500 text-sm mt-1.5 max-w-2xl">
                  Manage system administrators, configure role-based permissions, and control global system access policies.
                </p>
              </div>
              
              <div className="flex gap-3">
                <button 
                  onClick={handleExportLogs}
                  className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition-all shadow-sm"
                  style={{ fontWeight: 500 }}
                >
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  Export Logs
                </button>
              </div>
            </div>
            
        {/* Admin Users Table */}
        <div className="flex flex-col gap-4">
          <AdminUsersTable />
        </div>
        
        {/* Role Permissions & System Access Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 flex flex-col gap-4">
            <RolePermissions />
          </div>
          
          <div className="lg:col-span-1 flex flex-col gap-4">
            <SystemAccess />
          </div>
        </div>
      </div>
    </div>
  );
}