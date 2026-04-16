import React from 'react';
import { useLocation, Link } from 'react-router-dom';

interface HeaderProps {
  onMenuClick: () => void;
}

// Route to breadcrumb mapping
const routeBreadcrumbs: Record<string, { label: string; path?: string }[]> = {
  '/': [{ label: 'Dashboard' }],
  '/upload-receipt': [{ label: 'Receipts', path: '/receipts' }, { label: 'Upload Receipt' }],
  '/receipts': [{ label: 'Receipts' }, { label: 'Pending' }],
  '/approved': [{ label: 'Receipts', path: '/receipts' }, { label: 'Approved' }],
  '/rejected': [{ label: 'Receipts', path: '/receipts' }, { label: 'Rejected' }],
  '/all-receipts': [{ label: 'Receipts', path: '/receipts' }, { label: 'All Receipts' }],
  '/children': [{ label: 'Children' }, { label: 'All Children' }],
  '/child-balances': [{ label: 'Children', path: '/children' }, { label: 'Child Balances' }],
  '/pending-parents': [{ label: 'Parents' }, { label: 'Parent Approvals' }],
  '/all-parents': [{ label: 'Parents' }, { label: 'All Parents' }],
  '/services': [{ label: 'Services' }],
  '/daily-usage': [{ label: 'Daily Usage' }, { label: "Today's Checklist" }],
  '/usage-history': [{ label: 'Daily Usage', path: '/daily-usage' }, { label: 'Usage History' }],
  '/eligible-lists': [{ label: 'Daily Usage', path: '/daily-usage' }, { label: 'Eligible Lists' }],
  '/notifications': [{ label: 'Notifications' }],
  '/reports': [{ label: 'Reports' }],
  '/audit-logs': [{ label: 'Audit Logs' }],
  '/settings': [{ label: 'Settings' }],
  '/add-admin': [{ label: 'Settings', path: '/settings' }, { label: 'Add Admin' }],
};

export function Header({ onMenuClick }: HeaderProps) {
  const location = useLocation();
  
  // Get breadcrumbs for current route
  const getBreadcrumbs = () => {
    // Check exact match first
    if (routeBreadcrumbs[location.pathname]) {
      return routeBreadcrumbs[location.pathname];
    }
    
    // Check for dynamic routes (e.g., /receipts/:id)
    const pathSegments = location.pathname.split('/').filter(Boolean);
    if (pathSegments.length > 0) {
      const basePath = '/' + pathSegments[0];
      if (routeBreadcrumbs[basePath]) {
        const breadcrumbs = [...routeBreadcrumbs[basePath]];
        // Add the dynamic segment (e.g., receipt ID)
        if (pathSegments.length > 1) {
          breadcrumbs.push({ label: pathSegments[pathSegments.length - 1] });
        }
        return breadcrumbs;
      }
    }
    
    // Default breadcrumb
    return [{ label: 'Dashboard', path: '/dashboard' }];
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <header className="h-16 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 lg:px-8 z-20 flex-shrink-0 shadow-sm">
      <div className="flex items-center gap-3">
        <button 
          className="lg:hidden p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
          onClick={onMenuClick}
        >
          <span className="material-symbols-outlined">menu</span>
        </button>
        
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Link to="/dashboard" className="hover:text-[#2563eb] transition-colors" style={{ fontWeight: 500 }}>
            Admin
          </Link>
          {breadcrumbs.map((crumb, index) => (
            <React.Fragment key={index}>
          <span className="material-symbols-outlined text-[16px] text-slate-400">chevron_right</span>
              {crumb.path ? (
                <Link 
                  to={crumb.path} 
                  className="hover:text-[#2563eb] transition-colors"
                  style={{ fontWeight: 500 }}
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className={`${index === breadcrumbs.length - 1 ? 'text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs' : ''}`} style={{ fontWeight: index === breadcrumbs.length - 1 ? 600 : 500 }}>
                  {crumb.label}
          </span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
      
      <div className="flex items-center gap-5">
        <button className="p-2 text-slate-400 hover:text-[#2563eb] transition-colors rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 relative group">
          <span className="material-symbols-outlined group-hover:animate-pulse">notifications</span>
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-[#111827]"></span>
        </button>
      </div>
    </header>
  );
}