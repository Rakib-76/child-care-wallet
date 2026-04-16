import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardStats } from './components/DashboardStats';
import { PendingTable } from './components/PendingTable';
import { ServiceBlocks } from './components/ServiceBlocks';
import { LowBalances } from './components/LowBalances';
import { Receipts } from './pages/Receipts';
import { ApprovedReceipts } from './pages/ApprovedReceipts';
import { RejectedReceipts } from './pages/RejectedReceipts';
import { AllReceipts } from './pages/AllReceipts';
import { ReceiptDetail } from './pages/ReceiptDetail';
import { ApprovedReceiptDetail } from './pages/ApprovedReceiptDetail';
import { RejectedReceiptDetail } from './pages/RejectedReceiptDetail';
import { Children } from './pages/Children';
import { ChildBalances } from './pages/ChildBalances';
import { ChildDetail } from './pages/ChildDetail';
import { Services } from './pages/Services';
import { DailyUsage } from './pages/DailyUsage';
import { UsageHistory } from './pages/UsageHistory';
import { EligibleLists } from './pages/EligibleLists';
import { Notifications } from './pages/Notifications';
import { Reports } from './pages/Reports';
import { AuditLogs } from './pages/AuditLogs';
import { Settings } from './pages/Settings';
import { AddAdmin } from './pages/AddAdmin';
import { PendingParents } from './pages/PendingParents';
import { AllParents } from './pages/AllParents';
import { UploadReceipt } from './pages/UploadReceipt';
import { Signup } from './pages/Signup';
import { Home } from './pages/Home';

// Layout component for pages with sidebar
function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarScrollPosition, setSidebarScrollPosition] = useState(0);

  return (
    <div className="bg-[#f1f5f9] dark:bg-[#0f172a] text-slate-600 dark:text-slate-300 overflow-hidden h-screen flex antialiased">
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)} 
        scrollPosition={sidebarScrollPosition}
        onScrollPositionChange={(position) => setSidebarScrollPosition(position)}
      />
      
      <main className="flex-1 flex flex-col h-full overflow-hidden relative bg-[#f8fafc] dark:bg-[#0f172a]">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        {children}
      </main>
    </div>
  );
}
        
// Dashboard component
function Dashboard() {
  return (
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-[1600px] mx-auto flex flex-col gap-8">
            {/* Page Title Section */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-display text-slate-900 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
                  Overview
                </h2>
                <p className="text-slate-500 text-sm mt-1">
                  Welcome back, Alex. Here's your daily operations summary.
                </p>
              </div>
              <div>
            <Link 
              to="/daily-usage"
                  className="flex items-center gap-2 bg-[#2563eb] hover:bg-[#1d4ed8] text-white pl-4 pr-5 py-2.5 rounded-lg shadow-lg shadow-blue-500/20 transition-all active:scale-95 text-sm" 
                  style={{ fontWeight: 500 }}
                >
                  <span className="material-symbols-outlined text-[20px]">checklist</span>
                  <span className="hidden sm:inline">Open Today's Checklist</span>
                  <span className="sm:hidden">Today's Checklist</span>
            </Link>
              </div>
            </div>
            
            {/* Stats Cards */}
            <DashboardStats />
            
            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Pending Table */}
              <PendingTable />
              
              {/* Sidebar Widgets */}
              <div className="flex flex-col gap-6">
                <ServiceBlocks />
                <LowBalances />
              </div>
            </div>
          </div>
        </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Home/Landing Page - Standalone (no Layout) */}
        <Route path="/" element={<Home />} />
        
        {/* Signup Page - Standalone (no Layout) */}
        <Route path="/signup" element={<Signup />} />
        
        {/* Dashboard */}
        <Route path="/dashboard" element={
          <Layout>
            <Dashboard />
          </Layout>
        } />
        
        {/* Receipts Routes */}
        <Route path="/upload-receipt" element={
          <Layout>
            <UploadReceipt />
          </Layout>
        } />
        <Route path="/receipts" element={
          <Layout>
            <Receipts />
          </Layout>
        } />
        <Route path="/receipts/:id" element={
          <Layout>
            <ReceiptDetail />
          </Layout>
        } />
        <Route path="/approved" element={
          <Layout>
            <ApprovedReceipts />
          </Layout>
        } />
        <Route path="/approved/:id" element={
          <Layout>
            <ApprovedReceiptDetail />
          </Layout>
        } />
        <Route path="/rejected" element={
          <Layout>
            <RejectedReceipts />
          </Layout>
        } />
        <Route path="/rejected/:id" element={
          <Layout>
            <RejectedReceiptDetail />
          </Layout>
        } />
        <Route path="/all-receipts" element={
          <Layout>
            <AllReceipts />
          </Layout>
        } />
        
        {/* Children Routes */}
        <Route path="/children" element={
          <Layout>
            <Children />
          </Layout>
        } />
        <Route path="/child-balances" element={
          <Layout>
            <ChildBalances />
          </Layout>
        } />
        <Route path="/children/:id" element={
          <Layout>
            <ChildDetail />
          </Layout>
        } />
        
        {/* Parents Routes */}
        <Route path="/pending-parents" element={
          <Layout>
            <PendingParents />
          </Layout>
        } />
        <Route path="/all-parents" element={
          <Layout>
            <AllParents />
          </Layout>
        } />
        
        {/* Services Routes */}
        <Route path="/services" element={
          <Layout>
            <Services />
          </Layout>
        } />
        
        {/* Daily Usage Routes */}
        <Route path="/daily-usage" element={
          <Layout>
            <DailyUsage />
          </Layout>
        } />
        <Route path="/usage-history" element={
          <Layout>
            <UsageHistory />
          </Layout>
        } />
        <Route path="/eligible-lists" element={
          <Layout>
            <EligibleLists />
          </Layout>
        } />
        
        {/* System Routes */}
        <Route path="/notifications" element={
          <Layout>
            <Notifications />
          </Layout>
        } />
        <Route path="/reports" element={
          <Layout>
            <Reports />
          </Layout>
        } />
        <Route path="/audit-logs" element={
          <Layout>
            <AuditLogs />
          </Layout>
        } />
        <Route path="/settings" element={
          <Layout>
            <Settings />
          </Layout>
        } />
        <Route path="/add-admin" element={
          <Layout>
            <AddAdmin />
          </Layout>
        } />
        
        {/* Catch all - redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
