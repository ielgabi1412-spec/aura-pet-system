import React from 'react';
import { CloseIcon } from '../icons';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  reportId?: string;
}

export const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, title, children, reportId = 'printable-report' }) => {
  if (!isOpen) return null;

  const handlePrint = () => { window.print(); };

  const printStyles = `
    @media print {
      body * { visibility: hidden; }
      #${reportId}, #${reportId} * { visibility: visible; }
      #${reportId} { position: absolute; left: 0; top: 0; width: 100%; color: black !important; background: white !important; padding: 2rem; }
      .no-print { display: none !important; }
      .print-text-black { color: black !important; }
      .print-bg-transparent { background-color: transparent !important; }
      .print-border-gray { border-color: #ccc !important; }
    }
  `;

  return (
    <>
      <style>{printStyles}</style>
      <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 animate-fade-in-fast no-print">
        <div id={reportId} className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-4xl border border-gray-700 m-4 flex flex-col">
          <div className="flex justify-between items-center p-6 border-b border-gray-700 no-print">
            <h3 className="text-2xl font-bold text-red-500">{title}</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
              <CloseIcon className="w-6 h-6" />
            </button>
          </div>
          <div className="p-6 max-h-[70vh] overflow-y-auto">
            {children}
          </div>
          <div className="flex justify-end p-6 border-t border-gray-700 no-print">
            <button onClick={handlePrint} className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 transition-colors">
              Imprimir / Exportar PDF
            </button>
          </div>
        </div>
      </div>
    </>
  );
};