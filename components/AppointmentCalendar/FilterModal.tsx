import React, { useState, useEffect } from 'react';
import { AppointmentStatus, Client } from '../../types';
import { Modal } from '../ui/Modal';

interface FilterModalProps {
    isOpen: boolean;
    onClose: () => void;
    onGenerate: (filters: { statuses: AppointmentStatus[], startDate: string, endDate: string, clientId: string }) => void;
    clients: Client[];
}

export const FilterModal: React.FC<FilterModalProps> = ({ isOpen, onClose, onGenerate, clients }) => {
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [statuses, setStatuses] = useState<AppointmentStatus[]>([]);
    const [clientId, setClientId] = useState('');

    useEffect(() => {
        if (isOpen) {
            const today = new Date();
            const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
            const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
            setStartDate(startOfMonth);
            setEndDate(endOfMonth);
            setStatuses([]);
            setClientId('');
        }
    }, [isOpen]);

    const handleStatusToggle = (status: AppointmentStatus) => { 
        setStatuses(prev => prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]); 
    };

    const handleSubmit = () => { onGenerate({ startDate, endDate, statuses, clientId }); };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Gerar Relatório de Agendamentos">
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Período</label>
                    <div className="flex items-center gap-2">
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" />
                        <span className="text-gray-400">até</span>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" />
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Cliente (opcional)</label>
                    <select value={clientId} onChange={e => setClientId(e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition">
                        <option value="">Todos os Clientes</option>
                        {clients.sort((a, b) => a.name.localeCompare(b.name)).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Status (deixe em branco para todos)</label>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                        {Object.values(AppointmentStatus).map(status => (
                            <label key={status} className="flex items-center gap-2 bg-gray-700 p-2 rounded-lg cursor-pointer">
                                <input type="checkbox" checked={statuses.includes(status)} onChange={() => handleStatusToggle(status)} className="w-4 h-4 text-red-600 bg-gray-900 border-gray-500 rounded focus:ring-red-500" />
                                <span className="text-sm text-white">{status}</span>
                            </label>
                        ))}
                    </div>
                </div>
                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">Cancelar</button>
                    <button type="button" onClick={handleSubmit} className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 transition-colors">Gerar Relatório</button>
                </div>
            </div>
        </Modal>
    );
};
