
import React, { useState, useMemo } from 'react';
import { Client, Plan, Appointment, AppointmentStatus, PlanFrequency } from '../types';
import { Modal } from './ui/Modal';
import { MailIcon, PhoneIcon, MapPinIcon, ClipboardList, InfoIcon, WhatsAppIcon, ChevronDownIcon, RouteIcon, WalletIcon } from './icons';

interface ClientDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    client: Client | null;
    plan: Plan | null;
    appointments: Appointment[];
}

export const ClientDetailsModal: React.FC<ClientDetailsModalProps> = ({ isOpen, onClose, client, plan, appointments }) => {
    const [isPetsExpanded, setIsPetsExpanded] = useState(false);

    const usageStats = useMemo(() => {
        if (!client) return null;

        const today = new Date();
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);

        // Filter appointments for this client, this month, completed
        const completedAppointments = appointments.filter(app => 
            app.client_id === client.id &&
            app.status === AppointmentStatus.COMPLETED && 
            new Date(app.date) >= startOfMonth && 
            new Date(app.date) <= endOfMonth
        );

        const count = completedAppointments.length;
        const discountMultiplier = (1 - (client.discount || 0) / 100);
        
        let totalCost = 0;
        let baseCost = 0;
        let extraCost = 0;
        let limit = 0;
        let extraCount = 0;

        if (plan) {
            // Logic matches Dashboard.tsx
            const isWeekly = plan.frequency === PlanFrequency.WEEKLY;
            const multiplier = isWeekly ? 4 : 1;
            
            baseCost = plan.price * multiplier;
            limit = plan.sessions_per_frequency * multiplier;

            if (count > limit) {
                extraCount = count - limit;
                let unitPrice = plan.price_per_session;
                if (!unitPrice || unitPrice <= 0) {
                     unitPrice = plan.price / plan.sessions_per_frequency;
                }
                extraCost = extraCount * unitPrice;
            }
            
            totalCost = (baseCost + extraCost) * discountMultiplier;
        } else {
            totalCost = 0; 
        }

        return {
            count,
            limit,
            baseCost,
            extraCount,
            extraCost,
            totalCost,
            monthName: startOfMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
        };
    }, [client, plan, appointments]);

    if (!client) return null;

    const formatAddress = () => {
        const parts = [
            client.address_street,
            client.address_number,
            client.address_neighborhood,
            client.address_city,
            client.address_state,
            client.address_zip_code
        ].filter(Boolean);
        return parts.length > 0 ? parts.join(', ') : 'Endereço não cadastrado';
    };

    const fullAddress = formatAddress();
    const hasAddress = fullAddress !== 'Endereço não cadastrado';

    const handleWhatsAppClick = () => {
        if (!client.phone) return;
        const cleanPhone = client.phone.replace(/\D/g, '');
        const finalPhone = cleanPhone.length <= 11 ? `55${cleanPhone}` : cleanPhone;
        
        if (finalPhone) {
            window.open(`https://wa.me/${finalPhone}`, '_blank');
        }
    };

    const handleOpenMaps = () => {
        if (!hasAddress) return;
        const encodedAddress = encodeURIComponent(fullAddress);
        window.open(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`, '_blank');
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Detalhes do Cliente">
            <div className="space-y-6">
                {/* Header Profile */}
                <div className="flex items-center gap-4 pb-4 border-b border-gray-700">
                    <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center text-2xl font-bold text-black">
                        {client.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h3 className="text-2xl font-bold text-white">{client.name}</h3>
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${client.status === 'Ativo' ? 'bg-green-500/20 text-green-400' : 'bg-gray-700 text-gray-400'}`}>
                            {client.status}
                        </span>
                    </div>
                </div>

                {/* Contact Info */}
                <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Contato & Endereço</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-3 text-gray-300 bg-gray-900/50 p-3 rounded-lg">
                            <PhoneIcon className="w-5 h-5 text-red-500" />
                            <span className="flex-1 truncate">{client.phone || 'Sem telefone'}</span>
                            {client.phone && (
                                <button 
                                    onClick={handleWhatsAppClick}
                                    className="p-1.5 text-green-500 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                                    title="Conversar no WhatsApp"
                                >
                                    <WhatsAppIcon className="w-5 h-5" />
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-3 text-gray-300 bg-gray-900/50 p-3 rounded-lg">
                            <MailIcon className="w-5 h-5 text-red-500" />
                            <span className="truncate">{client.email || 'Sem e-mail'}</span>
                        </div>
                        <div className="col-span-1 md:col-span-2 flex items-center gap-3 text-gray-300 bg-gray-900/50 p-3 rounded-lg">
                            <MapPinIcon className="w-5 h-5 text-red-500 shrink-0" />
                            <span className="flex-1 truncate">{fullAddress}</span>
                            {hasAddress && (
                                <button 
                                    onClick={handleOpenMaps}
                                    className="p-1.5 text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                                    title="Abrir no Google Maps"
                                >
                                    <RouteIcon className="w-5 h-5" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Plan Info & Monthly Closing */}
                <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Plano & Financeiro</h4>
                    <div className="bg-gray-700/30 border border-gray-700 p-4 rounded-lg flex flex-col gap-4">
                        <div className="flex items-center justify-between border-b border-gray-600/50 pb-3">
                            <div className="flex items-center gap-3">
                                <ClipboardList className="w-5 h-5 text-red-500" />
                                <div>
                                    <p className="font-semibold text-white">{plan ? plan.name : 'Sem plano ativo'}</p>
                                    {plan && <p className="text-xs text-gray-400">Renovação {plan.frequency}</p>}
                                </div>
                            </div>
                            {plan && <span className="text-green-400 font-bold">R$ {plan.price.toFixed(2)}</span>}
                        </div>
                        
                        {usageStats && plan && (
                            <div className="bg-gray-800/50 p-3 rounded-md">
                                <p className="text-xs text-gray-400 font-semibold mb-2 uppercase flex items-center gap-2">
                                    <WalletIcon className="w-3 h-3" />
                                    Fechamento ({usageStats.monthName})
                                </p>
                                <div className="grid grid-cols-2 gap-y-2 text-sm">
                                    <span className="text-gray-300">Realizados:</span>
                                    <span className="text-right text-white font-medium">{usageStats.count} / {usageStats.limit}</span>
                                    
                                    <span className="text-gray-300">Valor Plano:</span>
                                    <span className="text-right text-white">R$ {usageStats.baseCost.toFixed(2)}</span>
                                    
                                    {usageStats.extraCount > 0 && (
                                        <>
                                            <span className="text-yellow-400">Excedentes ({usageStats.extraCount}x):</span>
                                            <span className="text-right text-yellow-400">+ R$ {usageStats.extraCost.toFixed(2)}</span>
                                        </>
                                    )}
                                    
                                    {client.discount && client.discount > 0 ? (
                                        <>
                                            <span className="text-green-400">Desconto ({client.discount}%):</span>
                                            <span className="text-right text-green-400">- R$ {(usageStats.baseCost + usageStats.extraCost - usageStats.totalCost).toFixed(2)}</span>
                                        </>
                                    ) : null}

                                    <div className="col-span-2 border-t border-gray-600 my-1"></div>
                                    
                                    <span className="font-bold text-white text-base">Total Estimado:</span>
                                    <span className="text-right font-bold text-red-400 text-base">R$ {usageStats.totalCost.toFixed(2)}</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Pets Section (Collapsible) */}
                <div className="space-y-3">
                     <button
                        onClick={() => setIsPetsExpanded(!isPetsExpanded)}
                        className="flex items-center justify-between w-full group"
                    >
                        <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider group-hover:text-white transition-colors">Pets ({client.pets.length})</h4>
                        <ChevronDownIcon className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isPetsExpanded ? 'rotate-180' : ''}`} />
                    </button>

                    {isPetsExpanded && (
                        <div className="space-y-3 animate-fade-in">
                            {client.pets.length > 0 ? client.pets.map((pet) => (
                                <div key={pet.id} className="bg-gray-700/30 border border-gray-700 p-4 rounded-lg">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-bold text-white text-lg">{pet.name} <span className="text-sm font-normal text-gray-400">({pet.breed})</span></p>
                                            <div className="flex flex-wrap gap-3 text-sm text-gray-300 mt-1">
                                                <span>{pet.age} anos</span>
                                                <span>•</span>
                                                <span>{pet.weight} kg</span>
                                                <span>•</span>
                                                <span>{pet.size}</span>
                                                {pet.birthdate && !pet.birthdate_unknown && (
                                                    <>
                                                        <span>•</span>
                                                        <span>Nascimento: {new Date(pet.birthdate).toLocaleDateString('pt-BR')}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    {pet.notes && (
                                        <div className="mt-3 pt-3 border-t border-gray-600/50">
                                            <p className="text-xs text-gray-400 italic flex gap-2">
                                                <InfoIcon className="w-3 h-3 mt-0.5" />
                                                {pet.notes}
                                            </p>
                                        </div>
                                    )}
                                    {pet.behavior && (
                                         <div className="mt-2">
                                            <p className="text-xs text-gray-500">Comportamento: {pet.behavior}</p>
                                         </div>
                                    )}
                                </div>
                            )) : (
                                <p className="text-gray-500 italic text-sm">Nenhum pet cadastrado.</p>
                            )}
                        </div>
                    )}
                </div>
            </div>
            <div className="flex justify-end gap-4 pt-4 border-t border-gray-700 mt-6">
                <button onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">
                    Fechar
                </button>
            </div>
        </Modal>
    );
};
