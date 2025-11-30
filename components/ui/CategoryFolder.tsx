import React, { useState } from 'react';
import { FolderIcon, FolderOpenIcon, ChevronDownIcon, EyeIcon, EyeOffIcon } from '../icons';

interface CategoryFolderProps {
    categoryName: string;
    planCount: number;
    children: React.ReactNode;
    onToggleVisibility?: () => void;
    isVisible?: boolean;
}

export const CategoryFolder: React.FC<CategoryFolderProps> = ({ categoryName, planCount, children, onToggleVisibility, isVisible = true }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className={`bg-gray-800 border rounded-xl overflow-hidden transition-all hover:shadow-lg hover:shadow-red-500/10 ${!isVisible ? 'border-gray-700 opacity-75' : 'border-gray-700'}`}>
            <div
                className="w-full flex items-center justify-between p-4 bg-gray-800"
            >
                <button 
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex items-center gap-3 flex-1 text-left focus:outline-none group"
                >
                    {isOpen ? <FolderOpenIcon className="w-6 h-6 text-red-500 transition-transform group-hover:scale-110" /> : <FolderIcon className="w-6 h-6 text-red-500 transition-transform group-hover:scale-110" />}
                    <h3 className={`text-xl font-semibold ${isVisible ? 'text-white' : 'text-gray-400'}`}>{categoryName}</h3>
                    <span className="text-sm font-medium text-gray-400 bg-gray-700 px-2 py-1 rounded-md ml-2">{planCount} {planCount === 1 ? 'plano' : 'planos'}</span>
                </button>

                <div className="flex items-center gap-3">
                    {onToggleVisibility && (
                        <button
                            onClick={(e) => { e.stopPropagation(); onToggleVisibility(); }}
                            className={`p-2 rounded-lg transition-colors ${isVisible ? 'text-gray-400 hover:text-white hover:bg-gray-700' : 'text-gray-500 bg-gray-900 hover:text-gray-300'}`}
                            title={isVisible ? "Ocultar todos no portal" : "Mostrar todos no portal"}
                        >
                            {isVisible ? <EyeIcon className="w-5 h-5" /> : <EyeOffIcon className="w-5 h-5" />}
                        </button>
                    )}
                    <button 
                        onClick={() => setIsOpen(!isOpen)}
                        className="p-2 text-gray-400 hover:text-white transition-colors"
                    >
                        <ChevronDownIcon className={`w-5 h-5 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                </div>
            </div>
            <div className={`transition-all duration-300 ease-in-out grid ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                <div className="overflow-hidden">
                    <div className="p-4 border-t border-gray-700 bg-gray-800/50">
                        <ul className="space-y-3">
                            {children}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};