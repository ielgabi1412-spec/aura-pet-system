
import React, { useState, useMemo } from 'react';
import { Appointment, AppointmentStatus, UserRole, Client, Plan, NotificationType } from './../types';
import { CheckIcon, FlagIcon, UserIcon, GroupIconComponent, ClockIcon, CalendarIcon, InfoIcon } from './icons';
import { useAppointments, useClients, useGroups, useSaveAppointment, useAuthStore, useUiStore, usePlans, useSendNotification } from './../hooks';
import { ObservationModal } from './shared/ObservationModal';
import { ClientDetailsModal } from './ClientDetailsModal';

const CheckinPage: React.FC = () => {
    const { data: appointments = [] } = useAppointments();
    const { data: clients = [] } = useClients();
    const { data: groups = [] } = useGroups();
    const { data: plans = [] } = usePlans();
    const { mutate: saveAppointment } = useSaveAppointment();
    const { mutate: sendNotification } = useSendNotification();
    const { showToast } = useUiStore();
    const today = new Date();
    
    const [updatingAppointments, setUpdatingAppointments] = useState<Set<string>>(new Set());
    const [observationModalState, setObservationModalState] = useState({ isOpen: false, appointment: null as Appointment | null });
    const [clientDetailsState, setClientDetailsState] = useState<{ isOpen: boolean, client: Client | null }>({ isOpen: false, client: null });

    const { pending, inProgress, completed } = useMemo(() => {
        const endOfToday = new Date(); 
        endOfToday.setHours(23, 59, 59, 999);
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const pendingAppointments = appointments
            .filter(a => a.status === AppointmentStatus.PENDING && new Date(a.date) <= endOfToday)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        const inProgressAppointments = appointments
            .filter(a => a.status === AppointmentStatus.IN_PROGRESS)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        const completedToday = appointments
            .filter(a => {
                const aDate = new Date(a.date);
                return a.status === AppointmentStatus.COMPLETED && aDate >= startOfToday && aDate <= endOfToday;
            })
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        return { 
            pending: pendingAppointments,
            inProgress: inProgressAppointments,
            completed: completedToday
        };
    }, [appointments]);
    
    const handleStatusChange = (appointment: Appointment, newStatus: AppointmentStatus, observation?: string) => {
        setUpdatingAppointments(prev => new Set(prev).add(appointment.id));
        
        const { user_id, ...appData } = appointment;
        
        saveAppointment({
            ...appData,
            status: newStatus,
            observation: [appointment.observation, observation].filter(Boolean).join('\n---\n'),
        }, {
            onSettled: () => {
                setUpdatingAppointments(prev => {
                    const next = new Set(prev);
                    next.delete(appointment.id);
                    return next;
                });
            }
        });
    };

    const handleOpenCompleteModal = (appointment: Appointment) => setObservationModalState({ isOpen: true, appointment });
    const handleCloseCompleteModal = () => setObservationModalState({ isOpen: false, appointment: null });

    const handleConfirmCompletion = (observation: string, notifyClient: boolean) => {
        if (observationModalState.appointment) {
            const appointment = observationModalState.appointment;
            handleStatusChange(appointment, AppointmentStatus.COMPLETED, observation);

            if (notifyClient) {
                // Determine who to notify
                const clientIdsToNotify: string[] = [];
                if (appointment.client_id) {
                    clientIdsToNotify.push(appointment.client_id);
                } else if (appointment.group_id) {
                     const group = groups.find(g => g.id === appointment.group_id);
                     if (group) {
                         clientIdsToNotify.push(...group.client_ids);
                     }
                }

                clientIdsToNotify.forEach(clientId => {
                     sendNotification({
                        clientId,
                        type: NotificationType.APPOINTMENT_COMPLETED,
                        message: `O atendimento do seu pet foi concluído! Observações: ${observation || 'Tudo correu bem.'}`
                    });
                });
            }
        }
        handleCloseCompleteModal();
    };

    const handleOpenClientDetails = (client: Client) => {
        setClientDetailsState({ isOpen: true, client });
    };

    const AppointmentCard: React.FC<{ app: Appointment }> = ({ app }) => {
        const client = clients.find(c => c.id === app.client_id);
        const pet = client?.pets.find(p => p.id === app.pet_id);
        const group = groups.find(g => g.id === app.group_id);
        const displayName = (pet?.nickname || pet?.name) || group?.name || app.title;
        const isOverdue = app.status === AppointmentStatus.PENDING && new Date(app.date) < new Date();
        const isUpdating = updatingAppointments.has(app.id);
        const animationClass = isUpdating ? 'opacity-50 pointer-events-none' : 'animate-fade-in';

        const ClientInfo = () => {
            if (group) {
                return (
                    <span className="text-sm text-gray-400">
                        {group.client_ids.length} membros
                    </span>
                );
            }
            if (client) {
                return (
                    <button 
                        onClick={() => handleOpenClientDetails(client)}
                        className="text-sm text-gray-400 hover:text-red-400 hover:underline text-left transition-colors"
                    >
                        {client.name}
                    </button>
                );
            }
            return <span className="text-sm text-gray-400">Agendamento</span>;
        };

        return (
            <div className={`bg-gray-900/50 p-4 rounded-xl flex flex-col gap-3 border border-gray-700/50 transition-all duration-300 hover:shadow-lg hover:shadow-red-500/10 ${animationClass}`}>
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        {app.group_id ? <GroupIconComponent className="w-6 h-6 text-gray-400" /> : <UserIcon className="w-6 h-6 text-gray-400" />}
                        <div className="flex flex-col">
                           <p className="font-semibold text-white">{displayName}</p>
                           <ClientInfo />
                        </div>
                    </div>
                    <span className={`font-bold text-lg ${isOverdue ? 'text-yellow-400' : 'text-gray-300'}`}>
                       {new Date(app.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                </div>
                
                {isOverdue && (
                    <div className="flex items-center gap-2 text-sm text-yellow-500 bg-yellow-500/10 px-3 py-1.5 rounded-md">
                        <ClockIcon className="w-4 h-4 shrink-0" />
                        <span className="font-medium">Atrasado</span>
                    </div>
                )}
                
                <div className="pt-3 mt-auto relative">
                   {isUpdating && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/50 rounded-lg z-10">
                           <svg className="animate-spin h-6 w-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        </div>
                   )}
                   {app.status === AppointmentStatus.PENDING && (
                       <button onClick={() => handleStatusChange(app, AppointmentStatus.IN_PROGRESS)} disabled={isUpdating} className="w-full flex items-center justify-center gap-2 bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-500 transition-colors text-sm disabled:opacity-70">
                           <CheckIcon className="w-5 h-5"/>
                           <span>Fazer Check-in</span>
                       </button>
                   )}
                   {app.status === AppointmentStatus.IN_PROGRESS && (
                       <button onClick={() => handleOpenCompleteModal(app)} disabled={isUpdating} className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-500 transition-colors text-sm disabled:opacity-70">
                           <FlagIcon className="w-5 h-5"/>
                           <span>Finalizar</span>
                       </button>
                   )}
                   {app.status === AppointmentStatus.COMPLETED && (
                        <div className="text-center font-semibold text-green-400 text-sm flex items-center justify-center gap-2">
                           <CheckIcon className="w-4 h-4" /> Atendimento Concluído
                       </div>
                   )}
               </div>
            </div>
        );
    };

    const KanbanColumn = ({ title, appointments, count, colorClass }: { title: string, appointments: Appointment[], count: number, colorClass: string}) => (
        <div className="bg-gray-800 border-t-4 rounded-t-lg rounded-b-xl border-gray-700 flex flex-col h-full" style={{borderColor: colorClass}}>
            <div className="p-4 border-b border-gray-700">
                <h3 className="text-lg font-bold text-white flex items-center gap-3">
                    <span className="text-sm font-semibold bg-gray-700 w-7 h-7 flex items-center justify-center rounded-full">{count}</span>
                    {title}
                </h3>
            </div>
            <div className="p-4 flex-1 overflow-y-auto no-scrollbar">
                {appointments.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                        {appointments.map(app => (<AppointmentCard key={app.id} app={app} />))}
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center h-full text-center min-h-[100px]">
                        <p className="text-gray-500 text-sm">Nenhum agendamento nesta etapa.</p>
                    </div>
                )}
            </div>
        </div>
    );
    
    if (pending.length === 0 && inProgress.length === 0 && completed.length === 0) {
        const { setView } = useUiStore.getState();
        return (
            <div className="h-full flex flex-col items-center justify-center text-center animate-fade-in">
                <CalendarIcon className="w-24 h-24 text-gray-700 mb-4" />
                <h2 className="text-2xl font-bold text-white">Nenhum agendamento para hoje.</h2>
                <p className="text-gray-400 mt-2 mb-6">Aproveite para organizar sua semana ou relaxar!</p>
                <button 
                    onClick={() => setView('calendar')} 
                    className="bg-red-500 text-black font-bold py-3 px-6 rounded-lg hover:bg-red-400 transition-transform hover:scale-105"
                >
                    Ir para a Agenda
                </button>
            </div>
        );
    }
    
    return (
        <div className="space-y-6 animate-fade-in h-full flex flex-col">
            <div className="flex flex-col md:flex-row justify-between items-center gap-2">
                <h2 className="text-3xl font-bold text-white">Quadro de Check-in</h2>
                <p className="font-semibold text-red-500 bg-gray-800 px-4 py-2 rounded-lg">
                    {today.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
                <KanbanColumn title="Aguardando" appointments={pending} count={pending.length} colorClass="#FBBF24" />
                <KanbanColumn title="Em Atendimento" appointments={inProgress} count={inProgress.length} colorClass="#3B82F6" />
                <KanbanColumn title="Finalizados" appointments={completed} count={completed.length} colorClass="#10B981" />
            </div>
            <ObservationModal 
                isOpen={observationModalState.isOpen} 
                onClose={handleCloseCompleteModal} 
                onConfirm={handleConfirmCompletion} 
                title="Finalizar Atendimento" 
                prompt="Adicione uma observação sobre o atendimento concluído. Esta nota será salva no histórico."
            />
            <ClientDetailsModal 
                isOpen={clientDetailsState.isOpen} 
                onClose={() => setClientDetailsState({ ...clientDetailsState, isOpen: false })} 
                client={clientDetailsState.client}
                plan={plans.find(p => p.id === clientDetailsState.client?.plan_id) || null}
                appointments={appointments}
            />
        </div>
    );
};

export default React.memo(CheckinPage);
