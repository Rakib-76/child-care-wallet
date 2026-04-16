import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function AddAdmin() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    role: 'receipt-reviewer'
  });

  const handleCancel = () => {
    navigate('/settings');
  };

  const handleSave = () => {
    console.log('Saving admin:', formData);
    // TODO: Add API call to save admin
    navigate('/settings');
  };

  const handleRoleChange = (role: string) => {
    setFormData({ ...formData, role });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Scrollable Page Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-[800px] mx-auto flex flex-col gap-6">
            {/* Page Heading */}
            <div className="flex flex-col gap-1">
              <h2 className="text-2xl text-slate-900 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
                Add New Administrator
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Create a new account for staff members to access the portal and manage operations.
              </p>
            </div>
            
            {/* Main Form Card */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="p-6 flex flex-col gap-8">
                {/* Personal Info Section */}
                <div className="flex flex-col gap-6">
                  <h3 className="text-base text-slate-900 dark:text-white flex items-center gap-2" style={{ fontWeight: 600 }}>
                    <span className="material-symbols-outlined text-[#137fec] text-[20px]">person</span>
                    Personal Information
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                        Full Name
                      </span>
                      <input 
                        className="form-input w-full rounded-lg border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm h-11 px-3 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] placeholder:text-slate-400"
                        placeholder="e.g. Sarah Smith"
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      />
                    </label>
                    
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                        Email Address
                      </span>
                      <input 
                        className="form-input w-full rounded-lg border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm h-11 px-3 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] placeholder:text-slate-400"
                        placeholder="e.g. sarah@school.com"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      />
                    </label>
                  </div>
                </div>
                
                <hr className="border-slate-100 dark:border-slate-800" />
                
                {/* Role Section */}
                <div className="flex flex-col gap-6">
                  <h3 className="text-base text-slate-900 dark:text-white flex items-center gap-2" style={{ fontWeight: 600 }}>
                    <span className="material-symbols-outlined text-[#137fec] text-[20px]">verified_user</span>
                    Assign Role
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Role Option 1 - Super Admin */}
                    <label 
                      className={`relative flex flex-col gap-3 p-4 rounded-xl border cursor-pointer hover:border-[#137fec]/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all ${
                        formData.role === 'super-admin' 
                          ? 'border-[#137fec] bg-[#137fec]/5 ring-1 ring-[#137fec]' 
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                      onClick={() => handleRoleChange('super-admin')}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`material-symbols-outlined text-[24px] transition-colors ${
                          formData.role === 'super-admin' ? 'text-[#137fec]' : 'text-slate-400'
                        }`}>
                          admin_panel_settings
                        </span>
                        <div className={`size-4 rounded-full border flex items-center justify-center ${
                          formData.role === 'super-admin' 
                            ? 'border-[#137fec] bg-[#137fec]' 
                            : 'border-slate-300 dark:border-slate-600'
                        }`}>
                          <div className={`size-2 rounded-full bg-white transition-opacity ${
                            formData.role === 'super-admin' ? 'opacity-100' : 'opacity-0'
                          }`}></div>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-slate-900 dark:text-white mb-1" style={{ fontWeight: 600 }}>
                          Super Admin
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Full access to all settings, financial data, and user management.
                        </p>
                      </div>
                    </label>
                    
                    {/* Role Option 2 - Receipt Reviewer */}
                    <label 
                      className={`relative flex flex-col gap-3 p-4 rounded-xl border cursor-pointer hover:border-[#137fec]/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all ${
                        formData.role === 'receipt-reviewer' 
                          ? 'border-[#137fec] bg-[#137fec]/5 ring-1 ring-[#137fec]' 
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                      onClick={() => handleRoleChange('receipt-reviewer')}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`material-symbols-outlined text-[24px] transition-colors ${
                          formData.role === 'receipt-reviewer' ? 'text-[#137fec]' : 'text-slate-400'
                        }`}>
                          receipt_long
                        </span>
                        <div className={`size-4 rounded-full border flex items-center justify-center ${
                          formData.role === 'receipt-reviewer' 
                            ? 'border-[#137fec] bg-[#137fec]' 
                            : 'border-slate-300 dark:border-slate-600'
                        }`}>
                          <div className={`size-2 rounded-full bg-white transition-opacity ${
                            formData.role === 'receipt-reviewer' ? 'opacity-100' : 'opacity-0'
                          }`}></div>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-slate-900 dark:text-white mb-1" style={{ fontWeight: 600 }}>
                          Receipt Reviewer
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Can view pending receipts, approve or reject them, and add notes.
                        </p>
                      </div>
                    </label>
                    
                    {/* Role Option 3 - Usage Tracker */}
                    <label 
                      className={`relative flex flex-col gap-3 p-4 rounded-xl border cursor-pointer hover:border-[#137fec]/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all ${
                        formData.role === 'usage-tracker' 
                          ? 'border-[#137fec] bg-[#137fec]/5 ring-1 ring-[#137fec]' 
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                      onClick={() => handleRoleChange('usage-tracker')}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`material-symbols-outlined text-[24px] transition-colors ${
                          formData.role === 'usage-tracker' ? 'text-[#137fec]' : 'text-slate-400'
                        }`}>
                          checklist
                        </span>
                        <div className={`size-4 rounded-full border flex items-center justify-center ${
                          formData.role === 'usage-tracker' 
                            ? 'border-[#137fec] bg-[#137fec]' 
                            : 'border-slate-300 dark:border-slate-600'
                        }`}>
                          <div className={`size-2 rounded-full bg-white transition-opacity ${
                            formData.role === 'usage-tracker' ? 'opacity-100' : 'opacity-0'
                          }`}></div>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-slate-900 dark:text-white mb-1" style={{ fontWeight: 600 }}>
                          Usage Tracker
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Can modify daily checklists, view children lists, and log attendance.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
              
              {/* Action Footer */}
              <div className="bg-slate-50 dark:bg-slate-800/50 px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button 
                  className="px-4 py-2 text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 transition-all"
                  style={{ fontWeight: 500 }}
                  type="button"
                  onClick={handleCancel}
                >
                  Cancel
                </button>
                <button 
                  className="px-4 py-2 text-sm text-white bg-[#137fec] rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#137fec] shadow-sm hover:shadow transition-all flex items-center gap-2"
                  style={{ fontWeight: 500 }}
                  type="button"
                  onClick={handleSave}
                >
                  <span className="material-symbols-outlined text-[18px]">save</span>
                  Save Admin
                </button>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}
