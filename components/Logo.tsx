import React from 'react';

export const Logo: React.FC<{ className?: string; iconOnly?: boolean; onClick?: () => void; }> = ({ className, iconOnly = false, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 text-left ${className || ''} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-red-500 rounded-lg`}
      aria-label="Go to dashboard"
    >
      <div className="h-12 w-12 bg-black rounded-lg flex-shrink-0 flex items-center justify-center border-2 border-red-500">
        <span className="text-red-500 text-3xl font-bold">
          A
        </span>
      </div>
      {!iconOnly && (
        <span className="text-2xl font-bold text-white tracking-wide whitespace-nowrap">
          Aura Pet
        </span>
      )}
    </button>
  );
};
