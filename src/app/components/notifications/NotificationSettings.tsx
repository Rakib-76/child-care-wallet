import React, { useState } from 'react';

interface NotificationOption {
  id: string;
  title: string;
  description: string;
  icon: string;
  iconColor: string;
  enabled: boolean;
}

export function NotificationSettings() {
  const [transactionAlerts, setTransactionAlerts] = useState<NotificationOption[]>([
    {
      id: 'receipt-approved',
      title: 'Receipt approved',
      description: 'Receive a notification when a receipt has been manually approved by an admin.',
      icon: 'check_circle',
      iconColor: 'green',
      enabled: true
    },
    {
      id: 'receipt-rejected',
      title: 'Receipt rejected',
      description: 'Receive a notification when a receipt is rejected due to invalid data or image quality.',
      icon: 'cancel',
      iconColor: 'red',
      enabled: true
    },
    {
      id: 'receipt-pending',
      title: 'Receipt pending',
      description: 'Notify me immediately when a new receipt is uploaded and awaits review.',
      icon: 'hourglass_empty',
      iconColor: 'amber',
      enabled: true
    }
  ]);

  const [balanceAlerts, setBalanceAlerts] = useState<NotificationOption[]>([
    {
      id: 'low-balance',
      title: 'Low balance alert (1 day)',
      description: "Send an alert if a child's account balance remains low for more than 24 hours.",
      icon: 'account_balance_wallet',
      iconColor: 'blue',
      enabled: false
    }
  ]);

  const toggleTransactionAlert = (id: string) => {
    setTransactionAlerts(transactionAlerts.map(alert =>
      alert.id === id ? { ...alert, enabled: !alert.enabled } : alert
    ));
  };

  const toggleBalanceAlert = (id: string) => {
    setBalanceAlerts(balanceAlerts.map(alert =>
      alert.id === id ? { ...alert, enabled: !alert.enabled } : alert
    ));
  };

  const getIconColorClasses = (color: string) => {
    const colors = {
      green: 'text-green-600 bg-green-50 dark:bg-green-900/20 dark:text-green-400',
      red: 'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400',
      amber: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-400',
      blue: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  const handleReset = () => {
    setTransactionAlerts(transactionAlerts.map(alert => ({ ...alert, enabled: true })));
    setBalanceAlerts(balanceAlerts.map(alert => ({ ...alert, enabled: false })));
  };

  const handleSave = () => {
    // Save preferences logic here
    console.log('Saving preferences...');
  };

  return (
    <>
      {/* Transaction Alerts Section */}
      <div className="bg-white dark:bg-[#1a2632] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
          <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
            Transaction Alerts
          </h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Control which receipt actions trigger an immediate notification.
          </p>
        </div>
        
        <div className="divide-y divide-slate-100 dark:divide-slate-700">
          {transactionAlerts.map((alert) => (
            <div 
              key={alert.id}
              className="flex items-center justify-between px-6 py-5 hover:bg-slate-50/30 dark:hover:bg-slate-800/20 transition-colors"
            >
              <div className="flex gap-4">
                <div className="flex-shrink-0 mt-1">
                  <span className={`material-symbols-outlined ${getIconColorClasses(alert.iconColor)} p-2 rounded-lg`}>
                    {alert.icon}
                  </span>
                </div>
                <div>
                  <h4 className="text-base text-slate-900 dark:text-slate-100" style={{ fontWeight: 500 }}>
                    {alert.title}
                  </h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {alert.description}
                  </p>
                </div>
              </div>
              
              <label className="relative inline-flex items-center cursor-pointer ml-4">
                <input 
                  type="checkbox" 
                  className="sr-only peer"
                  checked={alert.enabled}
                  onChange={() => toggleTransactionAlert(alert.id)}
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-[#137fec]"></div>
              </label>
            </div>
          ))}
        </div>
      </div>
      
      {/* Balance Monitoring Section */}
      <div className="bg-white dark:bg-[#1a2632] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
          <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
            Account Balance Monitoring
          </h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Automatic alerts for account status changes.
          </p>
        </div>
        
        <div className="divide-y divide-slate-100 dark:divide-slate-700">
          {balanceAlerts.map((alert) => (
            <div 
              key={alert.id}
              className="flex items-center justify-between px-6 py-5 hover:bg-slate-50/30 dark:hover:bg-slate-800/20 transition-colors"
            >
              <div className="flex gap-4">
                <div className="flex-shrink-0 mt-1">
                  <span className={`material-symbols-outlined ${getIconColorClasses(alert.iconColor)} p-2 rounded-lg`}>
                    {alert.icon}
                  </span>
                </div>
                <div>
                  <h4 className="text-base text-slate-900 dark:text-slate-100" style={{ fontWeight: 500 }}>
                    {alert.title}
                  </h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {alert.description}
                  </p>
                </div>
              </div>
              
              <label className="relative inline-flex items-center cursor-pointer ml-4">
                <input 
                  type="checkbox" 
                  className="sr-only peer"
                  checked={alert.enabled}
                  onChange={() => toggleBalanceAlert(alert.id)}
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-[#137fec]"></div>
              </label>
            </div>
          ))}
        </div>
      </div>
      
      {/* Action Buttons */}
      <div className="flex justify-end gap-3 pt-4 border-t border-transparent">
        <button 
          onClick={handleReset}
          className="px-6 py-2.5 text-sm text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
          style={{ fontWeight: 500 }}
        >
          Reset Defaults
        </button>
        <button 
          onClick={handleSave}
          className="px-6 py-2.5 text-sm text-white bg-[#137fec] rounded-lg hover:bg-blue-600 transition-all shadow-md shadow-[#137fec]/20 flex items-center gap-2"
          style={{ fontWeight: 500 }}
        >
          <span className="material-symbols-outlined text-[18px]">save</span>
          Save Preferences
        </button>
      </div>
    </>
  );
}
