import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import apiClient from '../utils/api';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  scrollPosition?: number;
  onScrollPositionChange?: (position: number) => void;
}

export function Sidebar({ isOpen, onClose, scrollPosition = 0, onScrollPositionChange }: SidebarProps) {
  const location = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [parentApprovalCount, setParentApprovalCount] = useState<number>(0);

  // Determine current page from location
  const getCurrentPage = () => {
    const path = location.pathname;
    if (path === '/dashboard' || path === '/') return 'dashboard';
    if (path.startsWith('/receipts/')) return 'receipts';
    if (path.startsWith('/approved/')) return 'approved';
    if (path.startsWith('/rejected/')) return 'rejected';
    if (path.startsWith('/children/')) return 'children';
    return path.substring(1).split('/')[0] || 'dashboard';
  };

  const isActive = (path: string) => location.pathname === path;

  const currentPage = getCurrentPage();

  const handleNavClick = () => {
    onClose(); // Close mobile sidebar after navigation
  };

  // Restore scroll position when component mounts or scrollPosition changes
  useEffect(() => {
    if (navRef.current && scrollPosition > 0) {
      navRef.current.scrollTop = scrollPosition;
    }
  }, [scrollPosition]);

  // Save scroll position when user scrolls
  const handleScroll = () => {
    if (navRef.current && onScrollPositionChange) {
      onScrollPositionChange(navRef.current.scrollTop);
    }
  };

  // Fetch pending receipts count from API
  const fetchPendingCount = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return; // Don't fetch if not authenticated
      }

      const response = await apiClient.get<{ success: boolean; total: number; data: any[] }>('/receipts/pending');
      
      if (response.data.success === true) {
        // Use total from API response, or fallback to data length
        const count = response.data.total || (Array.isArray(response.data.data) ? response.data.data.length : 0);
        setPendingCount(count);
      }
    } catch (err: any) {
      console.error('Error fetching pending receipts count:', err);
      // Don't update count on error, keep previous value
    }
  }, []);

  // Fetch pending parents count from API
  const fetchParentApprovalCount = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return; // Don't fetch if not authenticated
      }

      const response = await apiClient.post<{ success: boolean; data: any[] }>('/admin/parents/pending');
      
      if (response.data.success === true && Array.isArray(response.data.data)) {
        // Count only pending parents
        const count = response.data.data.filter((parent: any) => 
          (parent.user_status || parent.status) === 'pending'
        ).length;
        setParentApprovalCount(count);
      }
    } catch (err: any) {
      console.error('Error fetching pending parents count:', err);
      // Don't update count on error, keep previous value
    }
  }, []);

  // Fetch pending count on mount and when location changes (to refresh after approve/reject)
  useEffect(() => {
    fetchPendingCount();
    fetchParentApprovalCount();
    
    // Refresh counts every 30 seconds to keep them updated
    const interval = setInterval(() => {
      fetchPendingCount();
      fetchParentApprovalCount();
    }, 30000);
    
    return () => clearInterval(interval);
  }, [fetchPendingCount, fetchParentApprovalCount, location.pathname]);

  const getActiveClasses = (page: string) => {
    const isActive = currentPage === page;
    return isActive
      ? 'bg-blue-50 dark:bg-[#1e3a8a] text-[#2563eb] dark:text-[#60a5fa] border-r-[3px] border-[#2563eb] dark:border-[#60a5fa]'
      : 'text-slate-600 dark:text-slate-300';
  };

  const getIconClasses = (page: string) => {
    const isActive = currentPage === page;
    return isActive ? '' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300';
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <aside 
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-64 h-full bg-white dark:bg-[#111827] 
          border-r border-slate-200 dark:border-slate-800 
          flex flex-col flex-shrink-0
          transition-all duration-300
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-100 dark:border-slate-800/50">
          <div className="h-8 w-8 bg-blue-50 text-[#2563eb] rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">account_balance_wallet</span>
          </div>
          <div>
            <h1 className="font-display text-slate-800 dark:text-white text-sm leading-tight tracking-tight" style={{ fontWeight: 700 }}>
              My Childcare Wallet
            </h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
              Admin Portal
            </p>
          </div>
        </div>
        
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto text-sm scrollbar-hide" ref={navRef} onScroll={handleScroll}>
          <Link 
            to="/dashboard"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-l-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-left w-full ${
              isActive('/dashboard') 
                ? 'bg-blue-50 dark:bg-[#1e3a8a] text-[#2563eb] dark:text-[#60a5fa] border-r-[3px] border-[#2563eb] dark:border-[#60a5fa]' 
                : 'text-slate-600 dark:text-slate-300'
            }`}
            style={{ fontWeight: isActive('/dashboard') ? 500 : 400 }}
          >
            <span className="material-symbols-outlined text-[20px]">dashboard</span>
            <span>Dashboard</span>
          </Link>
          
          <div className="mt-6 mb-2 px-4 text-[10.4px] uppercase tracking-wider text-slate-400" style={{ fontWeight: 700 }}>
            Receipts
          </div>
          
          <Link 
            to="/upload-receipt"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('upload-receipt')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('upload-receipt')}`}>upload_file</span>
            <span>Upload Receipt</span>
          </Link>
          
          <Link 
            to="/receipts"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('receipts')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('receipts')}`}>pending</span>
            <span>Pending</span>
            {pendingCount > 0 && (
              <span className="ml-auto bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400 text-[10px] px-2 py-0.5 rounded-full" style={{ fontWeight: 700 }}>
                {pendingCount}
              </span>
            )}
          </Link>
          
          <Link 
            to="/approved"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('approved')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('approved')}`}>check_circle</span>
            <span>Approved</span>
          </Link>
          
          <Link 
            to="/rejected"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('rejected')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('rejected')}`}>cancel</span>
            <span>Rejected</span>
          </Link>
          
          <Link 
            to="/all-receipts"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('all-receipts')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('all-receipts')}`}>receipt_long</span>
            <span>All Receipts</span>
          </Link>
          
          <div className="mt-6 mb-2 px-4 text-[10.4px] uppercase tracking-wider text-slate-400" style={{ fontWeight: 700 }}>
            Children
          </div>
          
          <Link 
            to="/children"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('children')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('children')}`}>child_care</span>
            <span>All Children</span>
          </Link>
          
          <Link 
            to="/child-balances"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('child-balances')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('child-balances')}`}>account_balance</span>
            <span>Child Balances</span>
          </Link>
          
          <div className="mt-6 mb-2 px-4 text-[10.4px] uppercase tracking-wider text-slate-400" style={{ fontWeight: 700 }}>
            Parents
          </div>
          
          <Link 
            to="/pending-parents"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('pending-parents')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('pending-parents')}`}>how_to_reg</span>
            <span>Parent Approvals</span>
            {parentApprovalCount > 0 && (
              <span className="ml-auto bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400 text-[10px] px-2 py-0.5 rounded-full" style={{ fontWeight: 700 }}>
                {parentApprovalCount}
              </span>
            )}
          </Link>
          
          <Link 
            to="/all-parents"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('all-parents')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('all-parents')}`}>group</span>
            <span>All Parents</span>
          </Link>
          
          <div className="sidebar-divider">Services</div>
          
          <Link 
            to="/services"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('services')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('services')}`}>medical_services</span>
            <span>Service List</span>
          </Link>
          
          <div className="mt-6 mb-2 px-4 text-[10.4px] uppercase tracking-wider text-slate-400" style={{ fontWeight: 700 }}>
            Daily Usage
          </div>
          
          <Link 
            to="/daily-usage"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('daily-usage')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('daily-usage')}`}>checklist</span>
            <span>Today's Checklist</span>
          </Link>
          
          <Link 
            to="/usage-history"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('usage-history')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('usage-history')}`}>history</span>
            <span>Usage History</span>
          </Link>
          
          <Link 
            to="/eligible-lists"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('eligible-lists')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('eligible-lists')}`}>fact_check</span>
            <span>Eligible Lists</span>
          </Link>
          
          <div className="mt-6 mb-2 px-4 text-[10.4px] uppercase tracking-wider text-slate-400" style={{ fontWeight: 700 }}>
            System
          </div>
          
          <Link 
            to="/notifications"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('notifications')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('notifications')}`}>notifications</span>
            <span>Notifications</span>
          </Link>
          
          <Link 
            to="/reports"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('reports')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('reports')}`}>bar_chart</span>
            <span>Reports</span>
          </Link>
          
          <Link 
            to="/audit-logs"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('audit-logs')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('audit-logs')}`}>security</span>
            <span>Audit Logs</span>
          </Link>
          
          <Link 
            to="/settings"
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group text-left w-full ${getActiveClasses('settings')}`}
          >
            <span className={`material-symbols-outlined text-[20px] ${getIconClasses('settings')}`}>settings</span>
            <span>Settings</span>
          </Link>
        </nav>
        
        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors">
            <div 
              className="h-9 w-9 rounded-full bg-slate-200 bg-cover bg-center ring-2 ring-white dark:ring-slate-700" 
              style={{backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuBAIK-i0KFMNZOTiLyAKfNRfeQLaaWVX5L24HNf_pdQ7IXgUtk_2GKFXXxskKp-OqM5-UkqxwxYeA9MzKSVb1A0IyONZrqERUzNGH52TawLb8v8DNThnUoBGDzL5nxfuuUJJwbWVtbGjqTavwZpoxZnchw33MBAWR2R1ESRKWc_aJIBOdEWI-WHMHVBPbBbTI-GYG00lkYPimoiP6xWvSVShXtmgN4hVdorMkvAxcNHI5AhEqXE41zEijUA20PJouR9XB4mgWUnyA8')"}}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-800 dark:text-white truncate" style={{ fontWeight: 600 }}>Alex Morgan</p>
              <p className="text-[11px] text-slate-500 truncate">Super Admin</p>
            </div>
            <button className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
