import React from 'react';
import { NotificationSettings } from '../components/notifications/NotificationSettings';

export function Notifications() {
  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl tracking-tight text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                  Notifications Settings
                </h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1">
                  Manage automated system alerts and administrative notifications.
                </p>
              </div>
            </div>
            
        {/* Notification Settings */}
        <NotificationSettings />
      </div>
    </div>
  );
}
