
import React, { useState } from 'react';
import { Appointment, AppointmentStatus, CalendarEvent, Client, Group, NotificationType } from '../../types';
import { useClients, useGroups, useUiStore, useSendNotification } from '../../hooks';
import { getStatusColorDot, getStatusTextBgClass, isAuraAppointment, isHoliday, getLocalDateKey } from './utils';
import { Repeat } from 'lucide-react';
import { Calendar as GoogleCalendarIcon } from 'lucide-react';
import { ObservationModal } from '../shared/ObservationModal';

const isUpcoming = (appointment: Appointment): boolean => {
    if (appointment.status !== AppointmentStatus.PENDING) return false;
    const now = new Date().getTime();
    const appTime = new Date(appointment.date).getTime();
    const twentyFourHours = 24 * 60 * 60 * 1000;
    return appTime > now && appTime - now <= twentyFourHours;
};

const getPetNamesForGroup = (groupId: string | undefined, groups: Group[], clients: Client[]): string | null => {
    if (!groupId) return null;
    const group = groups.find(g => g.id === groupId);
    if (!group) return null;
    const petNames = group.client_ids.flatMap(clientId => {
        const client = clients.find(c => c.id === clientId);
        return client ? client.pets.map(p => p.nickname || p.name) : [];
    });
    return petNames.length > 0 ? petNames.join(', ') : null;
};

export const DayView: React.FC<{ currentDate: Date, appointmentsByDay: Map<string, CalendarEvent[]>, onEventClick: (event: CalendarEvent) => void, onSave: (appointment: Omit<Appointment, 'user_id' | 'id'> & { id?: string }) => void }> = ({ currentDate, appointmentsByDay, onEventClick, onSave }) => {
    const { data: clients = [] } = useClients();
    const { data: groups = [] } = useGroups();
    const { mutate: sendNotification } = useSendNotification();
    const { isGoogleSyncEnabled } = useUiStore();
    const [openStatusMenu, setOpenStatusMenu] = useState<string | null>(null);
    const dateKey = getLocalDateKey(currentDate);
    const dayAppointments = (appointmentsByDay.get(dateKey) || []).sort((a, b) => {
        const dateA = isAuraAppointment(a) ? a.date : isHoliday(a) ? a.date : a.start.dateTime;
        const dateB = isAuraAppointment(b) ? b.date : isHoliday(b) ? b.date : b.start.dateTime;
        return new Date(dateA).getTime() - new Date(dateB).getTime();
    });
    const [observationModalState, setObservationModalState] = useState({ isOpen: false, app: null as Appointment | null, newStatus: null as AppointmentStatus | null, title: '', prompt: '' });

    const handleOpenObservationModal = (app: Appointment, newStatus: AppointmentStatus) => { setObservationModalState({ isOpen: true, app, newStatus, title: newStatus === AppointmentStatus.COMPLETED ? 'Observação de Atendimento' : 'Motivo do Cancelamento', prompt: newStatus === AppointmentStatus.COMPLETED ? 'Adicione uma observação sobre o atendimento concluído.' : 'Por favor, descreva o motivo do cancelamento.' }); setOpenStatusMenu(null); };
    const handleCloseObservationModal = () => setObservationModalState({ isOpen: false, app: null, newStatus: null, title: '', prompt: '' });
    const handleConfirmObservation = (observation: string, notifyClient: boolean) => { 
        if (observationModalState.app && observationModalState.newStatus) {
            const { user_id, ...appData } = observationModalState.app;
            onSave({ ...appData, status: observationModalState.newStatus, observation });

             if (notifyClient && observationModalState.newStatus === AppointmentStatus.COMPLETED) {
                 const appointment = observationModalState.app;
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
        handleCloseObservationModal(); 
    };
    
    return (<div className="p-2 min-h-[400px]">{dayAppointments.length > 0 ? (<ul className="space-y-3">{dayAppointments.map(event => { 
        if (isHoliday(event)) {
            return (
                <li key={event.id} className="bg-cyan-900/20 border border-cyan-500/30 p-4 rounded-lg flex items-center justify-center gap-3">
                    <span className="text-2xl">🇧🇷</span>
                    <div>
                        <p className="font-bold text-cyan-400 text-lg">{event.title}</p>
                        <p className="text-cyan-600 text-sm">Feriado Nacional</p>
                    </div>
                </li>
            );
        } else if (isAuraAppointment(event)) {
            const app = event;
            const client = clients.find(c => c.id === app.client_id); const pet = client?.pets.find(p => p.id === app.pet_id); const group = groups.find(g => g.id === app.group_id); const displayName = (pet?.nickname || pet?.name) || group?.name || app.title; let subText: string; if (client) { subText = `Tutor: ${client.name}`; } else if (group) { if (app.attending_pet_ids && app.attending_pet_ids.length > 0) { const allPetsInGroup = group.client_ids.flatMap(cId => { const c = clients.find(client => client.id === cId); return c ? c.pets : []; }); const attendingNames = app.attending_pet_ids.map(pId => { const p = allPetsInGroup.find(p => p.id === pId); return p?.nickname || p?.name; }).filter(Boolean); subText = `Presentes: ${attendingNames.join(', ')}`; } else { const petNames = getPetNamesForGroup(app.group_id, groups, clients); subText = petNames ? `Grupo com ${petNames.split(', ').length} pets` : 'Grupo'; } } else { subText = 'Agendamento'; } const upcoming = isUpcoming(app); const canComplete = new Date(app.date) <= new Date(); return (<li key={app.id} onClick={() => { setOpenStatusMenu(null); onEventClick(app); }} className="cursor-pointer group bg-gray-900/50 hover:bg-gray-900 p-4 rounded-lg transition-all duration-200 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border border-transparent hover:border-red-500"><div className="flex items-center gap-4 flex-1 min-w-[220px]"><span className="font-bold text-red-500 text-base sm:text-lg w-16 sm:w-20 shrink-0">{new Date(app.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span><div className={`w-1.5 h-12 rounded-full ${getStatusColorDot(app.status)}`}></div><div className="flex-1 min-w-0"><div className="flex items-center gap-2">
    {isGoogleSyncEnabled && <span title="Sincronizado com Google Agenda"><GoogleCalendarIcon className="w-4 h-4 text-blue-400 shrink-0"/></span>}
    {app.series_id && <span title="Agendamento recorrente"><Repeat className="w-4 h-4 text-gray-400 shrink-0"/></span>}
    <p className="font-semibold text-white truncate">{displayName}</p></div><p className="text-sm text-gray-400 truncate" title={subText}>{subText}</p></div></div><div className="flex items-center gap-3">{upcoming && <div className="w-3 h-3 bg-red-500 rounded-full pulse-notification shrink-0" title="Agendamento próximo"></div>}<div className="relative shrink-0"><button type="button" onClick={(e) => { if (app.status === AppointmentStatus.PENDING) { e.stopPropagation(); setOpenStatusMenu(openStatusMenu === app.id ? null : app.id); } }} className={`px-3 py-1 text-xs font-semibold rounded-full transition-transform ${getStatusTextBgClass(app.status)} ${app.status === AppointmentStatus.PENDING ? 'cursor-pointer hover:scale-105' : ''}`} aria-haspopup="true" aria-expanded={openStatusMenu === app.id}>{app.status}</button>{openStatusMenu === app.id && (<div className="absolute right-0 top-full mt-2 w-48 bg-gray-700 border border-gray-600 rounded-lg shadow-lg z-10 p-2 space-y-2 animate-fade-in-fast" onClick={e => e.stopPropagation()}><p className="text-xs text-gray-400 px-2">Alterar status para:</p><button onClick={() => handleOpenObservationModal(app, AppointmentStatus.COMPLETED)} className={`w-full text-left px-3 py-2 text-sm rounded-md bg-green-500/20 text-green-300 hover:bg-green-500/30 transition-colors flex items-center gap-2 ${!canComplete ? 'opacity-50 cursor-not-allowed' : ''}`} disabled={!canComplete} title={!canComplete ? "Não é possível concluir um agendamento futuro." : ""}><div className="w-2 h-2 rounded-full bg-green-400"></div> Concluído</button><button onClick={() => handleOpenObservationModal(app, AppointmentStatus.CANCELLED)} className="w-full text-left px-3 py-2 text-sm rounded-md bg-red-500/20 text-red-300 hover:bg-red-500/30 transition-colors flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-400"></div> Cancelado</button></div>)}</div></div></li>);
        } else {
            const gEvent = event;
            return (
                <li key={gEvent.id} onClick={() => onEventClick(gEvent)} className="cursor-pointer group bg-gray-900/50 hover:bg-gray-900 p-4 rounded-lg transition-all duration-200 flex items-center space-x-4 border-2 border-dashed border-transparent hover:border-blue-500/50">
                    <span className="font-bold text-blue-400 text-lg w-16 sm:w-20">{new Date(gEvent.start.dateTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                    <div className="w-1.5 h-12 rounded-full bg-blue-500"></div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                           <GoogleCalendarIcon className="w-4 h-4 text-blue-400 shrink-0"/>
                           <p className="font-semibold text-white truncate">{gEvent.summary}</p>
                        </div>
                        <p className="text-sm text-gray-400 truncate">Evento do Google Agenda</p>
                    </div>
                </li>
            );
        }
    })}</ul>) : (<div className="text-center flex items-center justify-center min-h-[400px]"><p className="text-gray-400">Nenhum agendamento para este dia.</p></div>)}<ObservationModal isOpen={observationModalState.isOpen} onClose={handleCloseObservationModal} onConfirm={handleConfirmObservation} title={observationModalState.title} prompt={observationModalState.prompt}/></div>);
};
