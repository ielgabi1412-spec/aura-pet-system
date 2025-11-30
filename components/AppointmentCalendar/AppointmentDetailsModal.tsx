
import React, { useState } from 'react';
import { Appointment, CalendarEvent, Client } from '../../types';
import { useClients, useGroups, useUiStore, useAuthStore, usePlans, useAppointments } from '../../hooks';
import { CalendarIcon, FlagIcon, InfoIcon } from '../icons';
import { Repeat, Calendar as GoogleCalendarIcon } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { getStatusColorDot, getStatusTextBgClass, isAuraAppointment, isHoliday } from './utils';
import { ClientDetailsModal } from '../ClientDetailsModal';

interface AppointmentDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: CalendarEvent | null;
  onEdit: (appointment: Appointment) => void;
  onDelete: (variables: { appointmentId: string; seriesId?: string; allFuture?: boolean; }) => void;
}

export const AppointmentDetailsModal: React.FC<AppointmentDetailsModalProps> = ({ isOpen, onClose, event, onEdit, onDelete }) => {
  const { data: clients = [] } = useClients();
  const { data: groups = [] } = useGroups();
  const { data: plans = [] } = usePlans();
  const { data: appointments = [] } = useAppointments();
  const { isGoogleSyncEnabled } = useUiStore();
  const { currentUser } = useAuthStore();
  const [clientDetailsState, setClientDetailsState] = useState<{ isOpen: boolean, client: Client | null }>({ isOpen: false, client: null });

  if (!isOpen || !event) return null;

  const isAura = isAuraAppointment(event);

  const handleDelete = () => {
      if (isAura && window.confirm('Tem certeza que deseja excluir este agendamento? Esta ação não pode ser desfeita.')) {
          // TODO: Add logic for series deletion choice
          onDelete({ appointmentId: event.id, seriesId: event.series_id });
          onClose();
      }
  };

  const handleEdit = () => {
    if (isAura) {
      onEdit(event);
    }
  };
  
  const generateGoogleCalendarLink = (appointment: Appointment): string => {
    const defaultDuration = currentUser?.appointment_default_duration || 60;
    const startTime = new Date(appointment.date);
    const endTime = new Date(startTime.getTime() + defaultDuration * 60 * 1000);

    const formatGCDate = (date: Date) => date.toISOString().replace(/-|:|\.\d+/g, '');

    const client = clients.find(c => c.id === appointment.client_id);
    const pet = client?.pets.find(p => p.id === appointment.pet_id);
    const group = groups.find(g => g.id === appointment.group_id);
    const title = (pet?.nickname || pet?.name) || group?.name || appointment.title;

    // --- Build Location String ---
    let location = '';
    if (client) {
        const addressParts = [
            client.address_street,
            client.address_number,
            client.address_neighborhood,
            client.address_city,
            client.address_state,
        ].filter(Boolean);
        location = addressParts.join(', ');
    }

    // --- Build Detailed Description ---
    let details = `✨ Agendamento Aura Pet: ${title}\n\n`;

    if (client) {
        details += '👤 INFORMAÇÕES DO CLIENTE\n';
        details += `Nome: ${client.name}\n`;
        if (client.phone) details += `Telefone: ${client.phone}\n`;
        if (client.email) details += `Email: ${client.email}\n\n`;
    }

    if (pet) {
        details += '🐾 INFORMAÇÕES DO PET\n';
        details += `Nome: ${pet.name} ${pet.nickname ? `(${pet.nickname})` : ''}\n`;
        if (pet.breed) details += `Raça: ${pet.breed}\n`;
        if (pet.behavior) details += `Comportamento: ${pet.behavior}\n\n`;
    }
    
    if (group) {
        details += '👥 INFORMAÇÕES DO GRUPO\n';
        details += `Nome do Grupo: ${group.name}\n`;
        const memberNames = group.client_ids.map(id => clients.find(c => c.id === id)?.name).filter(Boolean);
        if(memberNames.length > 0) details += `Membros: ${memberNames.join(', ')}\n\n`;
    }

    if (location) {
        details += '📍 ENDEREÇO\n';
        details += `${location}\n\n`;
    }
    
    if (appointment.observation) {
        details += '📝 OBSERVAÇÕES\n';
        details += `${appointment.observation}\n`;
    }

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: `Aura Pet: ${title}`,
      dates: `${formatGCDate(startTime)}/${formatGCDate(endTime)}`,
      details: details.trim(),
    });

    if (location) {
        params.append('location', location);
    }

    return `https://www.google.com/calendar/render?${params.toString()}`;
  };


  let title = '', subText: React.ReactNode = '', dateInfo = '', description = null;
  let currentClient: Client | undefined;

  if (isAura) {
    const app = event;
    currentClient = clients.find(c => c.id === app.client_id);
    const pet = currentClient?.pets.find(p => p.id === app.pet_id);
    const group = groups.find(g => g.id === app.group_id);
    title = (pet?.nickname || pet?.name) || group?.name || app.title;
    
    if (currentClient) {
        subText = (
            <button 
                onClick={() => setClientDetailsState({ isOpen: true, client: currentClient! })}
                className="text-md text-gray-400 hover:text-red-400 hover:underline text-left"
            >
                {currentClient.name}
            </button>
        );
    } else {
        subText = group ? `${group.client_ids.length} membros` : 'Agendamento';
    }

    dateInfo = new Date(app.date).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' });
    description = app.observation;
  } else if (isHoliday(event)) {
    title = event.title;
    subText = 'Feriado Nacional';
    dateInfo = new Date(event.date).toLocaleDateString('pt-BR', { dateStyle: 'full' });
    description = null;
  } else {
    // Explicitly cast to GoogleCalendarEvent to satisfy TypeScript
    const googleEvent = event as import('../../types').GoogleCalendarEvent;
    
    title = googleEvent.summary;
    subText = 'Evento do Google Agenda';
    const startDate = new Date(googleEvent.start.dateTime);
    const endDate = new Date(googleEvent.end.dateTime);
    const isSameDay = startDate.toDateString() === endDate.toDateString();
    dateInfo = isSameDay
        ? `${startDate.toLocaleString('pt-BR', { dateStyle: 'full' })} das ${startDate.toLocaleTimeString('pt-BR', { timeStyle: 'short' })} às ${endDate.toLocaleTimeString('pt-BR', { timeStyle: 'short' })}`
        : `${startDate.toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })} a ${endDate.toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })}`;
    description = googleEvent.description;
  }

  return (
    <>
    <Modal isOpen={isOpen} onClose={onClose} title="Detalhes do Agendamento">
       <div className="space-y-6">
            <div className="flex items-center gap-4 pb-4 border-b border-gray-700">
                <div className={`w-3 h-12 rounded-full ${isAura ? getStatusColorDot(event.status) : 'bg-blue-500'}`}></div>
                <div>
                    <h4 className="text-xl font-bold text-white">{title}</h4>
                    <div className="text-md text-gray-400">{subText}</div>
                </div>
            </div>
            <div className="flex items-start gap-4"><CalendarIcon className="w-5 h-5 text-gray-400 mt-1 shrink-0" /><div><p className="font-semibold text-gray-300">Data e Hora</p><p className="text-white">{dateInfo}</p></div></div>
            {isAura && (<div className="flex items-start gap-4"><FlagIcon className="w-5 h-5 text-gray-400 mt-1 shrink-0" /><div><p className="font-semibold text-gray-300">Status</p><span className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusTextBgClass(event.status)}`}>{event.status}</span></div></div>)}
            {isAura && event.recurrence && (<div className="flex items-start gap-4"><Repeat className="w-5 h-5 text-gray-400 mt-1 shrink-0" /><div><p className="font-semibold text-gray-300">Recorrência</p><p className="text-white capitalize">{event.recurrence.frequency}{event.recurrence.end_date ? ` até ${new Date(event.recurrence.end_date).toLocaleDateString('pt-BR')}` : ''}</p></div></div>)}
            {isAura && isGoogleSyncEnabled && (
                <div className="flex items-start gap-4">
                    <GoogleCalendarIcon className="w-5 h-5 text-blue-400 mt-1 shrink-0" />
                    <div>
                        <p className="font-semibold text-gray-300">Integração</p>
                        <p className="text-white">Sincronizado com Google Agenda</p>
                    </div>
                </div>
            )}
            {description && (<div className="flex items-start gap-4"><InfoIcon className="w-5 h-5 text-gray-400 mt-1 shrink-0" /><div><p className="font-semibold text-gray-300">{isAura ? 'Observação' : 'Descrição'}</p><p className="text-white whitespace-pre-wrap bg-gray-900/50 p-3 rounded-md mt-1 max-h-40 overflow-y-auto">{description}</p></div></div>)}
            <div className="flex justify-end gap-4 pt-4 border-t border-gray-700">
                <button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">Fechar</button>
                {isAura ? (<>
                  <button type="button" onClick={handleDelete} className="bg-transparent text-red-500 font-bold py-2 px-6 rounded-lg hover:bg-red-500/10 transition-colors">Excluir</button>
                  <a 
                    href={generateGoogleCalendarLink(event)}
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="bg-gray-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
                  >
                      <GoogleCalendarIcon className="w-4 h-4" />
                      Adicionar
                  </a>
                  <button type="button" onClick={handleEdit} className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 transition-colors">Editar</button>
                </>) 
                : (<a href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer" className="bg-blue-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-400 transition-colors flex items-center gap-2"><GoogleCalendarIcon className="w-4 h-4" />Abrir no Google Agenda</a>)}
            </div>
       </div>
    </Modal>
    <ClientDetailsModal 
        isOpen={clientDetailsState.isOpen} 
        onClose={() => setClientDetailsState({ ...clientDetailsState, isOpen: false })} 
        client={clientDetailsState.client}
        plan={plans.find(p => p.id === clientDetailsState.client?.plan_id) || null}
        appointments={appointments}
    />
    </>
  );
};
