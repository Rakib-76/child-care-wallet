import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ServicesTable } from '../components/services/ServicesTable';

export function Services() {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
            {/* Page Title */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl tracking-tight text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                  Services Configuration
                </h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                  Manage services, sub-services, and configure settings for childcare programs.
                </p>
              </div>
            </div>
            
            {/* Services Table */}
            <ServicesTable />
          </div>
        </div>
    </div>
  );
}