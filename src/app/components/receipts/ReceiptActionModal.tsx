import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface Receipt {
  id: string;
  receipt_code: string;
  parent: string;
  child: string;
  amount: string;
}

interface ReceiptActionModalProps {
  isOpen: boolean;
  receipt: Receipt | null;
  onClose: () => void;
  onApprove: (receiptId: string) => Promise<void>;
  onReject: (receiptId: string, rejectReason: string) => Promise<void>;
  onViewDetail?: (receipt: Receipt) => void;
  isProcessing?: boolean;
}

export function ReceiptActionModal({
  isOpen,
  receipt,
  onClose,
  onApprove,
  onReject,
  onViewDetail,
  isProcessing = false
}: ReceiptActionModalProps) {
  const navigate = useNavigate();
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  if (!isOpen || !receipt) return null;

  const handleApprove = async () => {
    try {
      await onApprove(receipt.id);
      handleClose();
    } catch (error) {
      // Error handling is done in parent component
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      setRejectError('Please provide a reason for rejection');
      return;
    }

    try {
      await onReject(receipt.id, rejectReason.trim());
      handleClose();
    } catch (error) {
      // Error handling is done in parent component
    }
  };

  const handleClose = () => {
    setShowRejectForm(false);
    setRejectReason('');
    setRejectError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-md w-full animate-fade-in-down">
        {/* Header */}
        <div className="flex items-center gap-3 p-6 border-b border-slate-200 dark:border-slate-700">
          <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-2xl">
              receipt_long
            </span>
          </div>
          <div className="flex-1">
            <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
              Receipt Action
            </h3>
            <p className="text-sm text-slate-500">
              {receipt.receipt_code}
            </p>
          </div>
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Receipt Info */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">Parent & Child:</span>
              <span className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                {receipt.parent} • {receipt.child}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-400">Amount:</span>
              <span className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                {receipt.amount}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons or Reject Form */}
        <div className="p-6">
          {!showRejectForm ? (
            <div className="space-y-3">
              {onViewDetail && (
                <button
                  onClick={() => {
                    handleClose();
                    onViewDetail(receipt);
                  }}
                  disabled={isProcessing}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ fontWeight: 500 }}
                >
                  <span className="material-symbols-outlined text-[20px]">visibility</span>
                  View Details
                </button>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleApprove}
                  disabled={isProcessing}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ fontWeight: 600 }}
                >
                  {isProcessing ? (
                    <>
                      <span className="material-symbols-outlined text-[20px] animate-spin">sync</span>
                      Processing...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                      Approve
                    </>
                  )}
                </button>

                <button
                  onClick={() => setShowRejectForm(true)}
                  disabled={isProcessing}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ fontWeight: 600 }}
                >
                  <span className="material-symbols-outlined text-[20px]">cancel</span>
                  Reject
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                  Rejection Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => {
                    setRejectReason(e.target.value);
                    setRejectError(null);
                  }}
                  placeholder="Please provide a reason for rejecting this receipt..."
                  rows={4}
                  className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 resize-none"
                />
                {rejectError && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{rejectError}</p>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowRejectForm(false);
                    setRejectReason('');
                    setRejectError(null);
                  }}
                  disabled={isProcessing}
                  className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ fontWeight: 500 }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={isProcessing || !rejectReason.trim()}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ fontWeight: 600 }}
                >
                  {isProcessing ? (
                    <>
                      <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                      Processing...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">cancel</span>
                      Confirm Reject
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
