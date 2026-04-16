import React from 'react';

interface ReportCard {
  id: string;
  title: string;
  description: string;
  icon: string;
  iconColor: string;
  badge: string;
  badgeColor: string;
  updateInfo: string;
}

export function ReportCards() {
  const reports: ReportCard[] = [
    {
      id: 'eligible-lists',
      title: 'Eligible lists',
      description: 'Current enrollment status and active schedules for daily service eligibility checks.',
      icon: 'checklist',
      iconColor: 'indigo',
      badge: 'Daily',
      badgeColor: 'indigo',
      updateInfo: 'Updated: Today'
    },
    {
      id: 'usage-logs',
      title: 'Usage logs',
      description: 'Chronological logs of check-in/out times and service usage per child.',
      icon: 'history',
      iconColor: 'blue',
      badge: 'Live',
      badgeColor: 'blue',
      updateInfo: 'Real-time data'
    },
    {
      id: 'balance-summary',
      title: 'Balance summary',
      description: 'Outstanding balances categorized by payment status (Paid, Pending, Overdue).',
      icon: 'account_balance_wallet',
      iconColor: 'emerald',
      badge: 'Finance',
      badgeColor: 'emerald',
      updateInfo: 'Financial data'
    },
    {
      id: 'receipt-audit',
      title: 'Receipt audit log',
      description: 'Complete audit trail of receipts, including timestamps and admin actions.',
      icon: 'shield',
      iconColor: 'amber',
      badge: 'Audit',
      badgeColor: 'amber',
      updateInfo: 'Security log'
    }
  ];

  const getIconColorClasses = (color: string) => {
    const colors = {
      indigo: 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-100 dark:ring-indigo-800',
      blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 ring-1 ring-blue-100 dark:ring-blue-800',
      emerald: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-100 dark:ring-emerald-800',
      amber: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 ring-1 ring-amber-100 dark:ring-amber-800'
    };
    return colors[color as keyof typeof colors] || colors.indigo;
  };

  const getBadgeColorClasses = (color: string) => {
    const colors = {
      indigo: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 dark:text-indigo-300',
      blue: 'text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-300',
      emerald: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-300',
      amber: 'text-amber-600 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-300'
    };
    return colors[color as keyof typeof colors] || colors.indigo;
  };

  const handleExport = (reportId: string) => {
    console.log(`Exporting ${reportId}...`);
  };

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {reports.map((report) => (
        <div 
          key={report.id}
          className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 p-1 shadow-sm hover:shadow-md flex flex-col h-full transition-all hover:-translate-y-0.5"
        >
          <div className="p-5 flex-1 flex flex-col">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className={`p-2.5 ${getIconColorClasses(report.iconColor)} rounded-lg`}>
                <span className="material-symbols-outlined">{report.icon}</span>
              </div>
              <span className={`text-[10px] ${getBadgeColorClasses(report.badgeColor)} px-2 py-0.5 rounded-full uppercase tracking-wide`} style={{ fontWeight: 700 }}>
                {report.badge}
              </span>
            </div>
            
            {/* Content */}
            <h3 className="text-lg text-slate-900 dark:text-white mb-2" style={{ fontWeight: 600 }}>
              {report.title}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-4 line-clamp-3">
              {report.description}
            </p>
            
            {/* Footer */}
            <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-50 dark:border-slate-800">
              <span className="text-xs text-slate-400">{report.updateInfo}</span>
            </div>
          </div>
          
          {/* Export Button */}
          <button 
            onClick={() => handleExport(report.id)}
            className="w-full py-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm rounded-b-lg border-t border-slate-100 dark:border-slate-700 flex items-center justify-center gap-2 group-hover:text-[#3b82f6] transition-colors"
            style={{ fontWeight: 500 }}
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            Export to CSV
          </button>
        </div>
      ))}
    </div>
  );
}
