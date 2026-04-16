import React, { useState } from 'react';

interface AddServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (serviceData: any) => void;
}

export function AddServiceModal({ isOpen, onClose, onAdd }: AddServiceModalProps) {
  const [formData, setFormData] = useState({
    service: '',
    days: ''
  });

  const availableServices = [
    { name: 'Morning Care', icon: 'sunny', color: 'blue' },
    { name: 'Lunch Service', icon: 'restaurant', color: 'orange' },
    { name: 'After School', icon: 'menu_book', color: 'purple' },
    { name: 'Bus Service', icon: 'directions_bus', color: 'teal' },
    { name: 'Full Day', icon: 'wb_sunny', color: 'yellow' },
    { name: 'Half Day AM', icon: 'light_mode', color: 'amber' },
    { name: 'Half Day PM', icon: 'dark_mode', color: 'indigo' },
    { name: 'Extended Care', icon: 'schedule', color: 'green' }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const selectedService = availableServices.find(s => s.name === formData.service);
    if (!selectedService) return;

    const days = parseInt(formData.days) || 0;
    let status = 'blocked';
    if (days > 15) status = 'ok';
    else if (days > 3) status = 'low';
    
    const newService = {
      name: selectedService.name,
      icon: selectedService.icon,
      color: selectedService.color,
      days: `${days} Days`,
      status,
      daysNum: days
    };
    
    onAdd(newService);
    
    // Reset form
    setFormData({
      service: '',
      days: ''
    });
    
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1e293b] rounded-xl shadow-2xl max-w-md w-full">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
              Add Service
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Add a new service to this child's account
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-6 space-y-4">
            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Select Service <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={formData.service}
                onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
              >
                <option value="">Choose a service...</option>
                {availableServices.map((service) => (
                  <option key={service.name} value={service.name}>
                    {service.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Number of Days <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="0"
                value={formData.days}
                onChange={(e) => setFormData({ ...formData, days: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="Enter number of days"
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-3 bg-slate-50/50 dark:bg-slate-800/20">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
              style={{ fontWeight: 500 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2.5 text-sm text-white bg-[#137fec] rounded-lg hover:bg-[#0f6bd0] transition-all shadow-md shadow-[#137fec]/20"
              style={{ fontWeight: 500 }}
            >
              Add Service
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
