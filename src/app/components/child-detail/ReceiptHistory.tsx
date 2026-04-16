import React from 'react';

interface Receipt {
  id: string;
  date: string;
  service: string;
  amount: string;
  days: string;
  status: 'approved' | 'pending' | 'rejected';
}

interface ReceiptHistoryProps {
  childName: string;
}

export function ReceiptHistory({ childName }: ReceiptHistoryProps) {
  const receipts: Receipt[] = [
    {
      id: '#RCP-2024-1234',
      date: 'Jan 5, 2024',
      service: 'Morning Care',
      amount: '$450.00',
      days: '15 days',
      status: 'approved'
    },
    {
      id: '#RCP-2024-1189',
      date: 'Dec 28, 2023',
      service: 'Lunch Service',
      amount: '$225.00',
      days: '10 days',
      status: 'approved'
    },
    {
      id: '#RCP-2024-1156',
      date: 'Dec 20, 2023',
      service: 'After School',
      amount: '$375.00',
      days: '12 days',
      status: 'pending'
    },
    {
      id: '#RCP-2024-1098',
      date: 'Dec 15, 2023',
      service: 'Bus Service',
      amount: '$180.00',
      days: '8 days',
      status: 'approved'
    },
    {
      id: '#RCP-2024-1045',
      date: 'Dec 10, 2023',
      service: 'Morning Care',
      amount: '$300.00',
      days: '10 days',
      status: 'rejected'
    }
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200 dark:border-green-900" style={{ fontWeight: 500 }}>
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5"></span>
            Approved
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-900" style={{ fontWeight: 500 }}>
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 mr-1.5"></span>
            Pending
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-900" style={{ fontWeight: 500 }}>
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5"></span>
            Rejected
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white dark:bg-[#1a2632] rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
        <h3 className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
          Receipt History for {childName}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          All submitted receipts and their approval status
        </p>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800" style={{ fontWeight: 600 }}>
            <tr>
              <th className="px-6 py-3">Receipt ID</th>
              <th className="px-6 py-3">Date</th>
              <th className="px-6 py-3">Service</th>
              <th className="px-6 py-3">Amount</th>
              <th className="px-6 py-3">Days Added</th>
              <th className="px-6 py-3">Status</th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {receipts.map((receipt) => (
              <tr key={receipt.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                <td className="px-6 py-4 text-slate-900 dark:text-white font-mono text-xs" style={{ fontWeight: 500 }}>
                  {receipt.id}
                </td>
                <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                  {receipt.date}
                </td>
                <td className="px-6 py-4 text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                  {receipt.service}
                </td>
                <td className="px-6 py-4 text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                  {receipt.amount}
                </td>
                <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                  {receipt.days}
                </td>
                <td className="px-6 py-4">
                  {getStatusBadge(receipt.status)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {receipts.length === 0 && (
        <div className="p-12 text-center">
          <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 text-[48px] mb-3 block">
            receipt_long
          </span>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            No receipts found for this child
          </p>
        </div>
      )}
    </div>
  );
}
