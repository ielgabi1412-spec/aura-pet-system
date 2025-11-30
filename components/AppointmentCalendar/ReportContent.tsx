import React from 'react';
import { AppointmentStatus } from '../../types';
import { getStatusTextColorClass } from './utils';

export const ReportContent: React.FC<{ reportData: any }> = ({ reportData }) => {
    if (!reportData) return null;

    const { summary, details } = reportData;
    const Stat = ({ label, value, colorClass }: { label: string, value: string | number, colorClass: string }) => (
        <div className="bg-gray-700 p-4 rounded-lg print-bg-transparent print-border-gray border">
            <p className="text-sm text-gray-400 print-text-black">{label}</p>
            <p className={`text-2xl font-bold ${colorClass}`}>{value}</p>
        </div>
    );
    
    return (
        <div className="space-y-6 text-gray-300 print-text-black">
            <h4 className="text-lg font-semibold text-red-500 border-b border-gray-600 pb-2 print-text-black print-border-gray">Resumo do Período</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Stat label="Concluídos" value={summary[AppointmentStatus.COMPLETED] || 0} colorClass="text-green-400" />
                <Stat label="Pendentes" value={summary[AppointmentStatus.PENDING] || 0} colorClass="text-yellow-400" />
                <Stat label="Em Andamento" value={summary[AppointmentStatus.IN_PROGRESS] || 0} colorClass="text-blue-400" />
                <Stat label="Cancelados" value={summary[AppointmentStatus.CANCELLED] || 0} colorClass="text-red-400" />
            </div>
            <h4 className="text-lg font-semibold text-red-500 border-b border-gray-600 pb-2 mt-6 print-text-black print-border-gray">Agendamentos Detalhados</h4>
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="border-b border-gray-600 print-border-gray">
                        <tr>
                            <th className="p-2 text-sm font-semibold text-gray-300 print-text-black">Data/Hora</th>
                            <th className="p-2 text-sm font-semibold text-gray-300 print-text-black">Cliente/Grupo</th>
                            <th className="p-2 text-sm font-semibold text-gray-300 print-text-black">Pet/Serviço</th>
                            <th className="p-2 text-sm font-semibold text-gray-300 print-text-black">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {details.map((item: any) => (
                            <tr key={item.id} className="border-b border-gray-700 print-border-gray">
                                <td className="p-2 print-text-black">{new Date(item.date).toLocaleString('pt-BR')}</td>
                                <td className="p-2 print-text-black">{item.clientName}</td>
                                <td className="p-2 print-text-black">{item.petName}</td>
                                <td className={`p-2 font-semibold ${getStatusTextColorClass(item.status)}`}>{item.status}</td>
                            </tr>
                        ))}
                        {details.length === 0 && (
                            <tr>
                                <td colSpan={4} className="p-4 text-center text-gray-400 print-text-black">
                                    Nenhum agendamento encontrado para os filtros selecionados.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};