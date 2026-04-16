import React, { useState } from 'react';

interface EditChildModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (childData: any) => void;
  childData: any;
}

export function EditChildModal({ isOpen, onClose, onSave, childData }: EditChildModalProps) {
  const [formData, setFormData] = useState({
    name: childData?.name || '',
    age: childData?.age || '',
    grade: childData?.grade || '',
    guardianName: childData?.guardianName || '',
    guardianPhone: childData?.guardianPhone || '',
    guardianEmail: childData?.guardianEmail || '',
    emergencyName: childData?.emergencyName || '',
    emergencyPhone: childData?.emergencyPhone || '',
    emergencyRelation: childData?.emergencyRelation || '',
    importantNote: childData?.importantNote || '',
    status: childData?.status || 'active'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1e293b] rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">{/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
              Edit Child Information
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Update child details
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
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="px-6 py-6 space-y-4 overflow-y-auto flex-1">{/* Child Name */}
            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Child Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="Enter child's full name"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Age
              </label>
              <input
                type="number"
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="e.g., 8 Years Old"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Grade
              </label>
              <input
                type="text"
                value={formData.grade}
                onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="Enter child's grade"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Guardian Name
              </label>
              <input
                type="text"
                value={formData.guardianName}
                onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="Enter guardian's full name"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Guardian Phone
              </label>
              <input
                type="text"
                value={formData.guardianPhone}
                onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="Enter guardian's phone number"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Guardian Email
              </label>
              <input
                type="email"
                value={formData.guardianEmail}
                onChange={(e) => setFormData({ ...formData, guardianEmail: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="Enter guardian's email address"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Emergency Contact Name
              </label>
              <input
                type="text"
                value={formData.emergencyName}
                onChange={(e) => setFormData({ ...formData, emergencyName: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="Enter emergency contact's full name"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Emergency Contact Phone
              </label>
              <input
                type="text"
                value={formData.emergencyPhone}
                onChange={(e) => setFormData({ ...formData, emergencyPhone: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="Enter emergency contact's phone number"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Emergency Contact Relation
              </label>
              <input
                type="text"
                value={formData.emergencyRelation}
                onChange={(e) => setFormData({ ...formData, emergencyRelation: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="Enter emergency contact's relation to child"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Important Note
              </label>
              <textarea
                value={formData.importantNote}
                onChange={(e) => setFormData({ ...formData, importantNote: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                placeholder="Enter any important notes about the child"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="blocked">Blocked</option>
              </select>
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
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}