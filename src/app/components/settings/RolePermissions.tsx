import React from 'react';

interface Role {
  name: string;
  accessLevel: string;
  accessColor: string;
  capabilities: string;
}

export function RolePermissions() {
  const roles: Role[] = [
    {
      name: 'Super Admin',
      accessLevel: 'Full Access',
      accessColor: 'purple',
      capabilities: 'Manage admins, system settings, billing, full read/write access to all records, audit logs.'
    },
    {
      name: 'Manager',
      accessLevel: 'Operational',
      accessColor: 'blue',
      capabilities: 'Manage children, approve/reject receipts, view reports, manage services. Cannot change system settings.'
    },
    {
      name: 'Viewer',
      accessLevel: 'Read Only',
      accessColor: 'slate',
      capabilities: 'View-only access to children lists, daily usage, and receipts. Cannot perform actions.'
    }
  ];

  const getAccessColorClasses = (color: string) => {
    const colors = {
      purple: 'bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400 border-purple-100 dark:border-purple-800/30',
      blue: 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 border-blue-100 dark:border-blue-800/30',
      slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700'
    };
    return colors[color as keyof typeof colors] || colors.slate;
  };

  return (
    <div className="bg-white dark:bg-[#1e293b] rounded-xl shadow-sm dark:shadow-none dark:border dark:border-slate-700 overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-700/50">
        <h3 className="text-slate-900 dark:text-white flex items-center gap-2 text-lg" style={{ fontWeight: 700 }}>
          Role Permissions
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">Global permission rules for administrative roles (Read-only).</p>
      </div>
      
      {/* Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50/50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 border-b border-slate-100 dark:border-slate-700" style={{ fontWeight: 600 }}>
            <tr>
              <th className="px-6 py-3">Role</th>
              <th className="px-6 py-3">Access Level</th>
              <th className="px-6 py-3">Capabilities</th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
            {roles.map((role, index) => (
              <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                {/* Role Name */}
                <td className="px-6 py-5 text-slate-900 dark:text-white align-top" style={{ fontWeight: 500 }}>
                  {role.name}
                </td>
                
                {/* Access Level */}
                <td className="px-6 py-5 align-top">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs border ${getAccessColorClasses(role.accessColor)}`} style={{ fontWeight: 700 }}>
                    {role.accessLevel}
                  </span>
                </td>
                
                {/* Capabilities */}
                <td className="px-6 py-5 text-slate-600 dark:text-slate-400 text-sm align-top leading-relaxed">
                  {role.capabilities}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
