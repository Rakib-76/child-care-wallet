import React, { useState } from 'react';

interface AuditLog {
  id: string;
  admin: {
    name: string;
    role: string;
    avatar?: string;
    initials?: string;
    type?: 'user' | 'bot';
  };
  action: {
    type: string;
    color: string;
  };
  reference: {
    title: string;
    detail: string;
    icon: string;
  };
  timestamp: string;
}

export function AuditLogTable() {
  const [currentPage, setCurrentPage] = useState(1);

  const auditLogs: AuditLog[] = [
    {
      id: '1',
      admin: {
        name: 'Alex Morgan',
        role: 'Super Admin',
        avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBAIK-i0KFMNZOTiLyAKfNRfeQLaaWVX5L24HNf_pdQ7IXgUtk_2GKFXXxskKp-OqM5-UkqxwxYeA9MzKSVb1A0IyONZrqERUzNGH52TawLb8v8DNThnUoBGDzL5nxfuuUJJwbWVtbGjqTavwZpoxZnchw33MBAWR2R1ESRKWc_aJIBOdEWI-WHMHVBPbBbTI-GYG00lkYPimoiP6xWvSVShXtmgN4hVdorMkvAxcNHI5AhEqXE41zEijUA20PJouR9XB4mgWUnyA8'
      },
      action: {
        type: 'Approved',
        color: 'emerald'
      },
      reference: {
        title: 'Receipt #REC-2023-001',
        detail: 'Child: Liam Johnson',
        icon: 'face'
      },
      timestamp: 'Oct 24, 09:35 AM'
    },
    {
      id: '2',
      admin: {
        name: 'Sarah Smith',
        role: 'Finance Manager',
        initials: 'SS'
      },
      action: {
        type: 'Rejected',
        color: 'rose'
      },
      reference: {
        title: 'Receipt #INV-22',
        detail: 'Child: Sophia Davis',
        icon: 'face'
      },
      timestamp: 'Oct 24, 09:10 AM'
    },
    {
      id: '3',
      admin: {
        name: 'Alex Morgan',
        role: 'Super Admin',
        avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBAIK-i0KFMNZOTiLyAKfNRfeQLaaWVX5L24HNf_pdQ7IXgUtk_2GKFXXxskKp-OqM5-UkqxwxYeA9MzKSVb1A0IyONZrqERUzNGH52TawLb8v8DNThnUoBGDzL5nxfuuUJJwbWVtbGjqTavwZpoxZnchw33MBAWR2R1ESRKWc_aJIBOdEWI-WHMHVBPbBbTI-GYG00lkYPimoiP6xWvSVShXtmgN4hVdorMkvAxcNHI5AhEqXE41zEijUA20PJouR9XB4mgWUnyA8'
      },
      action: {
        type: 'Updated',
        color: 'sky'
      },
      reference: {
        title: 'Child Balance',
        detail: 'Noah Wilson (Manual Adj)',
        icon: 'edit_note'
      },
      timestamp: 'Oct 24, 08:45 AM'
    },
    {
      id: '4',
      admin: {
        name: 'System Automator',
        role: 'Bot',
        type: 'bot'
      },
      action: {
        type: 'Blocked',
        color: 'amber'
      },
      reference: {
        title: 'Service Access: Lunch',
        detail: 'Mason Lee (Zero Balance)',
        icon: 'warning'
      },
      timestamp: 'Oct 24, 08:00 AM'
    },
    {
      id: '5',
      admin: {
        name: 'Mike Ross',
        role: 'Staff Admin',
        initials: 'MR'
      },
      action: {
        type: 'Created',
        color: 'violet'
      },
      reference: {
        title: 'New Service',
        detail: 'Winter Holiday Camp 2023',
        icon: 'event'
      },
      timestamp: 'Oct 23, 04:15 PM'
    },
    {
      id: '6',
      admin: {
        name: 'Alex Morgan',
        role: 'Super Admin',
        avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBAIK-i0KFMNZOTiLyAKfNRfeQLaaWVX5L24HNf_pdQ7IXgUtk_2GKFXXxskKp-OqM5-UkqxwxYeA9MzKSVb1A0IyONZrqERUzNGH52TawLb8v8DNThnUoBGDzL5nxfuuUJJwbWVtbGjqTavwZpoxZnchw33MBAWR2R1ESRKWc_aJIBOdEWI-WHMHVBPbBbTI-GYG00lkYPimoiP6xWvSVShXtmgN4hVdorMkvAxcNHI5AhEqXE41zEijUA20PJouR9XB4mgWUnyA8'
      },
      action: {
        type: 'Login',
        color: 'indigo'
      },
      reference: {
        title: 'System Access',
        detail: 'IP: 192.168.1.1',
        icon: 'router'
      },
      timestamp: 'Oct 23, 08:30 AM'
    },
    {
      id: '7',
      admin: {
        name: 'Sarah Smith',
        role: 'Finance Manager',
        initials: 'SS'
      },
      action: {
        type: 'Export',
        color: 'slate'
      },
      reference: {
        title: 'Monthly Financial Report',
        detail: 'Format: PDF',
        icon: 'picture_as_pdf'
      },
      timestamp: 'Oct 22, 05:00 PM'
    }
  ];

  const getActionColorClasses = (color: string) => {
    const colors = {
      emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20',
      rose: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 border-rose-100 dark:border-rose-500/20',
      sky: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400 border-sky-100 dark:border-sky-500/20',
      amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border-amber-100 dark:border-amber-500/20',
      violet: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400 border-violet-100 dark:border-violet-500/20',
      indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400 border-indigo-100 dark:border-indigo-500/20',
      slate: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-600'
    };
    return colors[color as keyof typeof colors] || colors.slate;
  };

  const handleView = (logId: string) => {
    console.log(`Viewing log ${logId}...`);
  };

  return (
    <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          {/* Table Header */}
          <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="px-6 py-4 text-xs text-slate-500 uppercase tracking-wider w-1/4" style={{ fontWeight: 600 }}>
                Admin
              </th>
              <th className="px-6 py-4 text-xs text-slate-500 uppercase tracking-wider w-1/6" style={{ fontWeight: 600 }}>
                Action
              </th>
              <th className="px-6 py-4 text-xs text-slate-500 uppercase tracking-wider w-1/3" style={{ fontWeight: 600 }}>
                Reference Detail
              </th>
              <th className="px-6 py-4 text-xs text-slate-500 uppercase tracking-wider w-1/6" style={{ fontWeight: 600 }}>
                Timestamp
              </th>
              <th className="px-6 py-4 text-right text-xs text-slate-500 uppercase tracking-wider" style={{ fontWeight: 600 }}></th>
            </tr>
          </thead>
          
          {/* Table Body */}
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50 bg-white dark:bg-[#1e293b]">
            {auditLogs.map((log) => (
              <tr key={log.id} className="group transition-colors hover:bg-[#f8fafc] dark:hover:bg-[#1e293b]">
                {/* Admin */}
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {log.admin.type === 'bot' ? (
                      <div className="h-9 w-9 rounded-full bg-slate-800 text-white flex items-center justify-center ring-2 ring-white dark:ring-slate-700 shadow-sm">
                        <span className="material-symbols-outlined text-[18px]">smart_toy</span>
                      </div>
                    ) : log.admin.avatar ? (
                      <div 
                        className="h-9 w-9 rounded-full bg-slate-200 bg-cover bg-center ring-2 ring-white dark:ring-slate-800"
                        style={{ backgroundImage: `url('${log.admin.avatar}')` }}
                      ></div>
                    ) : (
                      <div className={`h-9 w-9 rounded-full flex items-center justify-center text-xs ring-2 ring-white dark:ring-slate-800 ${
                        log.admin.name === 'Sarah Smith' ? 'bg-purple-100 text-purple-600' : 'bg-orange-100 text-orange-600'
                      }`} style={{ fontWeight: 700 }}>
                        {log.admin.initials}
                      </div>
                    )}
                    <div>
                      <div className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                        {log.admin.name}
                      </div>
                      <div className="text-[11px] text-slate-500" style={{ fontWeight: 500 }}>
                        {log.admin.role}
                      </div>
                    </div>
                  </div>
                </td>
                
                {/* Action */}
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border ${getActionColorClasses(log.action.color)}`} style={{ fontWeight: 600 }}>
                    {log.action.type}
                  </span>
                </td>
                
                {/* Reference Detail */}
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                      {log.reference.title}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">{log.reference.icon}</span>
                      {log.reference.detail}
                    </span>
                  </div>
                </td>
                
                {/* Timestamp */}
                <td className="px-6 py-4 text-slate-600 dark:text-slate-400 text-xs" style={{ fontWeight: 500, fontFamily: 'monospace' }}>
                  {log.timestamp}
                </td>
                
                {/* View Button */}
                <td className="px-6 py-4 text-right">
                  <button 
                    onClick={() => handleView(log.id)}
                    className="p-1.5 text-slate-400 hover:text-[#137fec] hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-all"
                  >
                    <span className="material-symbols-outlined text-[20px]">visibility</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Pagination Footer */}
      <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30 flex items-center justify-between rounded-b-xl">
        <span className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
          Showing 1 to 7 of 1,204 entries
        </span>
        
        <div className="flex items-center gap-2">
          <button 
            disabled
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-white border border-transparent hover:border-slate-200 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-all disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">chevron_left</span>
          </button>
          <button 
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-white border border-transparent hover:border-slate-200 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">chevron_right</span>
          </button>
        </div>
      </div>
    </div>
  );
}
