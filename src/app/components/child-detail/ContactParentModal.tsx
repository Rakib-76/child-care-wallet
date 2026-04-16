import React, { useState } from 'react';

interface ContactParentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (message: string) => void;
}

export function ContactParentModal({ isOpen, onClose, onSend }: ContactParentModalProps) {
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSend(message);
    setMessage('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1e293b] rounded-xl shadow-2xl max-w-lg w-full">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
              Contact Parent / Guardian
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Send a message to the parent or guardian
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
          <div className="px-6 py-6">
            <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-100 dark:border-blue-800">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-[20px]">info</span>
                <div className="flex-1">
                  <p className="text-sm text-blue-800 dark:text-blue-300" style={{ fontWeight: 600 }}>
                    Recipients:
                  </p>
                  <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
                    Sarah James (Mother) - sarah.j@example.com<br />
                    Michael James (Father) - m.james@example.com
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={8}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all resize-none"
                placeholder="Type your message here..."
              />
              <p className="text-xs text-slate-500 mt-2">
                This message will be sent via email to all parent/guardian contacts on file.
              </p>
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
              className="flex items-center gap-2 px-4 py-2.5 text-sm text-white bg-[#137fec] rounded-lg hover:bg-[#0f6bd0] transition-all shadow-md shadow-[#137fec]/20"
              style={{ fontWeight: 500 }}
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
              Send Message
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
