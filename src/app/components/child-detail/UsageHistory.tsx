import React from 'react';

interface UsageRecord {
  id: string;
  date: string;
  service: string;
  checkIn: string;
  checkOut: string;
  duration: string;
  notes?: string;
}

interface UsageHistoryProps {
  childName: string;
}

export function UsageHistory({ childName }: UsageHistoryProps) {
  const usageRecords: UsageRecord[] = [
    {
      id: '#USE-2024-0156',
      date: 'Jan 8, 2024',
      service: 'Morning Care',
      checkIn: '7:30 AM',
      checkOut: '9:00 AM',
      duration: '1.5 hrs',
      notes: 'Breakfast included'
    },
    {
      id: '#USE-2024-0155',
      date: 'Jan 8, 2024',
      service: 'Lunch Service',
      checkIn: '12:00 PM',
      checkOut: '1:00 PM',
      duration: '1 hr'
    },
    {
      id: '#USE-2024-0154',
      date: 'Jan 7, 2024',
      service: 'Morning Care',
      checkIn: '7:45 AM',
      checkOut: '9:00 AM',
      duration: '1.25 hrs'
    },
    {
      id: '#USE-2024-0153',
      date: 'Jan 7, 2024',
      service: 'After School',
      checkIn: '3:30 PM',
      checkOut: '5:45 PM',
      duration: '2.25 hrs',
      notes: 'Homework assistance provided'
    },
    {
      id: '#USE-2024-0152',
      date: 'Jan 6, 2024',
      service: 'Bus Service',
      checkIn: '3:15 PM',
      checkOut: '3:45 PM',
      duration: '30 min',
      notes: 'Route B - Home drop-off'
    },
    {
      id: '#USE-2024-0151',
      date: 'Jan 6, 2024',
      service: 'Morning Care',
      checkIn: '7:15 AM',
      checkOut: '9:00 AM',
      duration: '1.75 hrs'
    },
    {
      id: '#USE-2024-0150',
      date: 'Jan 5, 2024',
      service: 'Lunch Service',
      checkIn: '12:00 PM',
      checkOut: '1:00 PM',
      duration: '1 hr'
    },
    {
      id: '#USE-2024-0149',
      date: 'Jan 5, 2024',
      service: 'After School',
      checkIn: '3:30 PM',
      checkOut: '6:00 PM',
      duration: '2.5 hrs',
      notes: 'Extended care - parent called ahead'
    }
  ];

  return (
    <div className="bg-white dark:bg-[#1a2632] rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
        <h3 className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
          Usage History for {childName}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Daily service usage and attendance records
        </p>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800" style={{ fontWeight: 600 }}>
            <tr>
              <th className="px-6 py-3">Record ID</th>
              <th className="px-6 py-3">Date</th>
              <th className="px-6 py-3">Service</th>
              <th className="px-6 py-3">Check In</th>
              <th className="px-6 py-3">Check Out</th>
              <th className="px-6 py-3">Duration</th>
              <th className="px-6 py-3">Notes</th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {usageRecords.map((record) => (
              <tr key={record.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                <td className="px-6 py-4 text-slate-900 dark:text-white font-mono text-xs" style={{ fontWeight: 500 }}>
                  {record.id}
                </td>
                <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                  {record.date}
                </td>
                <td className="px-6 py-4 text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                  {record.service}
                </td>
                <td className="px-6 py-4 text-slate-600 dark:text-slate-400 font-mono text-xs">
                  {record.checkIn}
                </td>
                <td className="px-6 py-4 text-slate-600 dark:text-slate-400 font-mono text-xs">
                  {record.checkOut}
                </td>
                <td className="px-6 py-4 text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                  {record.duration}
                </td>
                <td className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs max-w-xs truncate">
                  {record.notes || '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {usageRecords.length === 0 && (
        <div className="p-12 text-center">
          <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 text-[48px] mb-3 block">
            history
          </span>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            No usage records found for this child
          </p>
        </div>
      )}
    </div>
  );
}
