import React, { useState } from 'react';

interface ReceiptImagePreviewProps {
  imageUrl: string;
}

export function ReceiptImagePreview({ imageUrl }: ReceiptImagePreviewProps) {
  const [zoom, setZoom] = useState(1);

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.2, 2));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.2, 0.5));
  };

  const handleOpenNew = () => {
    window.open(imageUrl, '_blank');
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col h-full min-h-[500px]">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
        <span className="text-xs uppercase tracking-wider text-slate-500" style={{ fontWeight: 600 }}>
          Receipt Preview
        </span>
        <div className="flex items-center gap-1">
          <button 
            onClick={handleZoomOut}
            className="p-1 text-slate-500 hover:text-[#137fec] hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition"
          >
            <span className="material-symbols-outlined text-[20px]">zoom_out</span>
          </button>
          <button 
            onClick={handleZoomIn}
            className="p-1 text-slate-500 hover:text-[#137fec] hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition"
          >
            <span className="material-symbols-outlined text-[20px]">zoom_in</span>
          </button>
          <button 
            onClick={handleOpenNew}
            className="p-1 text-slate-500 hover:text-[#137fec] hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition ml-2"
          >
            <span className="material-symbols-outlined text-[20px]">open_in_new</span>
          </button>
        </div>
      </div>
      
      {/* Image Container */}
      <div className="flex-1 bg-slate-100 dark:bg-slate-900 relative flex items-center justify-center p-4 group cursor-zoom-in overflow-hidden">
        <div 
          className="relative w-full h-full max-h-[600px] shadow-lg transform group-hover:scale-[1.02] transition-transform duration-300"
          style={{ transform: `scale(${zoom})` }}
        >
          <img 
            src={imageUrl}
            alt="Scanned paper receipt showing detailed transaction items and totals"
            className="w-full h-full object-cover rounded-md opacity-90 dark:opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-md pointer-events-none"></div>
        </div>
      </div>
    </div>
  );
}
