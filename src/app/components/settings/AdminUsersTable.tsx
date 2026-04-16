import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  initials?: string;
  role: 'Super Admin' | 'Manager' | 'Viewer';
  roleColor: string;
  roleIcon: string;
  status: 'Active' | 'Disabled';
  lastActive: string;
}

export function AdminUsersTable() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  const adminUsers: AdminUser[] = [
    {
      id: '1',
      name: 'Alex Morgan',
      email: 'alex.morgan@childcare.com',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBAIK-i0KFMNZOTiLyAKfNRfeQLaaWVX5L24HNf_pdQ7IXgUtk_2GKFXXxskKp-OqM5-UkqxwxYeA9MzKSVb1A0IyONZrqERUzNGH52TawLb8v8DNThnUoBGDzL5nxfuuUJJwbWVtbGjqTavwZpoxZnchw33MBAWR2R1ESRKWc_aJIBOdEWI-WHMHVBPbBbTI-GYG00lkYPimoiP6xWvSVShXtmgN4hVdorMkvAxcNHI5AhEqXE41zEijUA20PJouR9XB4mgWUnyA8',
      role: 'Super Admin',
      roleColor: 'purple',
      roleIcon: 'verified_user',
      status: 'Active',
      lastActive: 'Just now'
    },
    {
      id: '2',
      name: 'Sarah Connor',
      email: 'sarah.c@childcare.com',
      initials: 'SC',
      role: 'Manager',
      roleColor: 'blue',
      roleIcon: 'admin_panel_settings',
      status: 'Active',
      lastActive: '2 hours ago'
    },
    {
      id: '3',
      name: 'John Doe',
      email: 'j.doe@childcare.com',
      initials: 'JD',
      role: 'Viewer',
      roleColor: 'slate',
      roleIcon: 'visibility',
      status: 'Disabled',
      lastActive: 'Oct 12, 2023'
    }
  ];

  const getRoleColorClasses = (color: string) => {
    const colors = {
      purple: 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800/30',
      blue: 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800/30',
      slate: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
    };
    return colors[color as keyof typeof colors] || colors.slate;
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUsers(adminUsers.map(user => user.id));
    } else {
      setSelectedUsers([]);
    }
  };

  const handleSelectUser = (userId: string, checked: boolean) => {
    if (checked) {
      setSelectedUsers([...selectedUsers, userId]);
    } else {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    }
  };

  const handleAddAdmin = () => {
    navigate('/add-admin');
  };

  const handleEdit = (userId: string) => {
    console.log(`Editing user ${userId}...`);
  };

  const handleToggleStatus = (userId: string) => {
    console.log(`Toggling status for user ${userId}...`);
  };

  return (
    <div className="bg-white dark:bg-[#1e293b] rounded-xl shadow-sm dark:shadow-none dark:border dark:border-slate-700 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700/50">
        <div>
          <h3 className="text-slate-900 dark:text-white flex items-center gap-2 text-lg" style={{ fontWeight: 700 }}>
            Admin Users
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Active administrators and their roles.</p>
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:flex-initial group">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px] group-focus-within:text-[#137fec] transition-colors">
              search
            </span>
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] w-full sm:w-64 placeholder-slate-400 transition-all outline-none"
              placeholder="Search admins..."
            />
          </div>
          
          {/* Add Admin Button */}
          <button 
            onClick={handleAddAdmin}
            className="bg-[#137fec] hover:bg-[#0b63c1] text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition-all shadow-md shadow-[#137fec]/20 whitespace-nowrap"
            style={{ fontWeight: 500 }}
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Add Admin</span>
          </button>
        </div>
      </div>
      
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50/50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 border-b border-slate-100 dark:border-slate-700" style={{ fontWeight: 600 }}>
            <tr>
              <th className="px-6 py-3 w-10 pl-6">
                <input 
                  type="checkbox"
                  checked={selectedUsers.length === adminUsers.length}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="rounded border-slate-300 text-[#137fec] focus:ring-[#137fec] h-4 w-4"
                />
              </th>
              <th className="px-6 py-3">User Details</th>
              <th className="px-6 py-3">Assigned Role</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Last Active</th>
              <th className="px-6 py-3 text-right pr-6">Actions</th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
            {adminUsers.map((user) => (
              <tr 
                key={user.id}
                className={`group hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors ${
                  user.status === 'Disabled' ? 'opacity-70 hover:opacity-100' : ''
                }`}
              >
                {/* Checkbox */}
                <td className="px-6 py-4 pl-6">
                  <input 
                    type="checkbox"
                    checked={selectedUsers.includes(user.id)}
                    onChange={(e) => handleSelectUser(user.id, e.target.checked)}
                    className="rounded border-slate-300 text-[#137fec] focus:ring-[#137fec] h-4 w-4"
                  />
                </td>
                
                {/* User Details */}
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {user.avatar ? (
                      <div 
                        className="h-10 w-10 rounded-full bg-slate-200 bg-cover bg-center ring-2 ring-white dark:ring-slate-700 shadow-sm"
                        style={{ backgroundImage: `url('${user.avatar}')` }}
                      ></div>
                    ) : (
                      <div className={`h-10 w-10 rounded-full flex items-center justify-center text-sm ring-2 ring-white dark:ring-slate-700 shadow-sm ${
                        user.initials === 'SC' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'
                      }`} style={{ fontWeight: 700 }}>
                        {user.initials}
                      </div>
                    )}
                    <div>
                      <div className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                        {user.name}
                      </div>
                      <div className="text-xs text-slate-500" style={{ fontWeight: 500 }}>
                        {user.email}
                      </div>
                    </div>
                  </div>
                </td>
                
                {/* Role */}
                <td className="px-6 py-4">
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs ${getRoleColorClasses(user.roleColor)}`} style={{ fontWeight: 600 }}>
                    <span className="material-symbols-outlined text-[14px]">{user.roleIcon}</span>
                    {user.role}
                  </div>
                </td>
                
                {/* Status */}
                <td className="px-6 py-4">
                  {user.status === 'Active' ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/30 text-xs" style={{ fontWeight: 700 }}>
                      <span className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${user.lastActive === 'Just now' ? 'animate-pulse' : ''}`}></span>
                      Active
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 text-xs" style={{ fontWeight: 700 }}>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                      Disabled
                    </div>
                  )}
                </td>
                
                {/* Last Active */}
                <td className="px-6 py-4 text-slate-500 text-xs" style={{ fontWeight: 500, fontFamily: 'monospace' }}>
                  {user.lastActive}
                </td>
                
                {/* Actions */}
                <td className="px-6 py-4 text-right pr-6">
                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleEdit(user.id)}
                      className="p-1.5 text-slate-400 hover:text-[#137fec] hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                      title="Edit"
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button 
                      onClick={() => handleToggleStatus(user.id)}
                      className={`p-1.5 text-slate-400 rounded transition-colors ${
                        user.status === 'Active' 
                          ? 'hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20' 
                          : 'hover:text-green-500 hover:bg-green-50 dark:hover:bg-green-900/20'
                      }`}
                      title={user.status === 'Active' ? 'Disable' : 'Enable'}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {user.status === 'Active' ? 'block' : 'check_circle'}
                      </span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Footer */}
      <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing <span className="text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>3</span> of 3 admins
        </span>
        
        <div className="flex gap-2">
          <button 
            disabled
            className="px-3 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 hover:text-[#137fec] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            Previous
          </button>
          <button 
            disabled
            className="px-3 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 hover:text-[#137fec] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}