
import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { BellIcon } from '../icons';

interface ObservationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (observation: string, notifyClient: boolean) => void;
    title: string;
    prompt: string;
}

export const ObservationModal: React.FC<ObservationModalProps> = ({ isOpen, onClose, onConfirm, title, prompt }) => {
    const [observation, setObservation] = useState('');
    const [notifyClient, setNotifyClient] = useState(false);
    
    useEffect(() => { 
        if (isOpen) {
            setObservation('');
            setNotifyClient(false);
        } 
    }, [isOpen]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onConfirm(observation, notifyClient);
    };

    if (!isOpen) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <label htmlFor="observation" className="block text-sm font-medium text-gray-300">
                    {prompt}
                </label>
                <textarea
                    id="observation"
                    rows={4}
                    value={observation}
                    onChange={(e) => setObservation(e.target.value)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"
                    placeholder="Digite sua observação aqui..."
                />
                
                <div className="flex items-center gap-2 bg-gray-700/50 p-3 rounded-lg border border-gray-600 cursor-pointer" onClick={() => setNotifyClient(!notifyClient)}>
                     <div className={`w-5 h-5 rounded flex items-center justify-center border ${notifyClient ? 'bg-red-500 border-red-500' : 'bg-gray-800 border-gray-500'}`}>
                         {notifyClient && <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>}
                     </div>
                     <div className="flex-1 select-none">
                        <span className="text-sm font-medium text-gray-200 flex items-center gap-2">
                            <BellIcon className="w-4 h-4 text-yellow-400" />
                            Notificar cliente (Portal e App)
                        </span>
                     </div>
                </div>

                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">
                        Cancelar
                    </button>
                    <button type="submit" className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 transition-colors">
                        Salvar
                    </button>
                </div>
            </form>
        </Modal>
    );
};