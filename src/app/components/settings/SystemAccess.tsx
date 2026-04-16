import React, { useState } from 'react';

interface AccessSetting {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
}

export function SystemAccess() {
  const [settings, setSettings] = useState<AccessSetting[]>([
    {
      id: 'maintenance-mode',
      label: 'Maintenance Mode',
      description: 'Disables access for all non-admin users immediately.',
      enabled: false
    },
    {
      id: 'allow-registration',
      label: 'Allow Admin Registration',
      description: 'Allow new admins to self-register via invite link.',
      enabled: true
    },
    {
      id: 'enforce-2fa',
      label: 'Enforce 2FA',
      description: 'Require Two-Factor Authentication for all admin roles.',
      enabled: true
    },
    {
      id: 'api-access',
      label: 'Public API Access',
      description: 'Enable API endpoints for external integrations.',
      enabled: false
    }
  ]);

  const toggleSetting = (id: string) => {
    setSettings(settings.map(setting =>
      setting.id === id ? { ...setting, enabled: !setting.enabled } : setting
    ));
  };

  const handleSaveChanges = () => {
    console.log('Saving system access settings...', settings);
  };

  return (
    <div className="bg-white dark:bg-[#1e293b] rounded-xl shadow-sm dark:shadow-none dark:border dark:border-slate-700 overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-700/50">
        <h3 className="text-slate-900 dark:text-white flex items-center gap-2 text-lg" style={{ fontWeight: 700 }}>
          System Access
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">Configure global security and access policies.</p>
      </div>
      
      {/* Settings */}
      <div className="p-6 flex-1 flex flex-col gap-8">
        {settings.map((setting) => (
          <div key={setting.id} className="flex items-center justify-between gap-4">
            <div>
              <label className="text-slate-900 dark:text-white text-sm block mb-1" style={{ fontWeight: 600 }}>
                {setting.label}
              </label>
              <p className="text-xs text-slate-500 leading-relaxed">
                {setting.description}
              </p>
            </div>
            
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input 
                type="checkbox" 
                className="sr-only peer"
                checked={setting.enabled}
                onChange={() => toggleSetting(setting.id)}
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#137fec]/20 dark:peer-focus:ring-[#137fec]/40 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-[#137fec] shadow-inner"></div>
            </label>
          </div>
        ))}
      </div>
      
      {/* Footer */}
      <div className="p-4 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-700 flex justify-end">
        <button 
          onClick={handleSaveChanges}
          className="bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 text-white text-sm py-2 px-4 rounded-lg transition-all shadow-sm"
          style={{ fontWeight: 600 }}
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}
