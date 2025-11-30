
import React, { useState, useMemo } from 'react';
import { Appointment, CalendarEvent, Client, Group, UserRole } from '../../types';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, ReportsIcon, ClockIcon } from '../icons';
import { useAppointments, useClients, useGroups, useSaveAppointment, useDeleteAppointment, useUiStore, useAuthStore } from '../../hooks';
import { isAuraAppointment, isHoliday, getLocalDateKey } from './utils';
import { getHolidays } from './holidays';

import { MonthView } from './MonthView';
import { WeekView } from './WeekView';
import { DayView } from './DayView';
import { AppointmentFormModal } from './AppointmentFormModal';
import { AppointmentDetailsModal } from './AppointmentDetailsModal';
import { FilterModal } from './FilterModal';
import { ReportModal } from '../ui/ReportModal';
import { ReportContent } from './ReportContent';

const AppointmentCalendar: React.FC = () => {
    const { data: appointments = [] } = useAppointments();
    const { data: clients = [] } = useClients();
    const { data: groups = [] } = useGroups();
    const { mutate: onSaveAppointment } = useSaveAppointment();
    const { mutate: onDeleteAppointment } = useDeleteAppointment();
    const { currentUser } = useAuthStore();
    const { calendarView: view, setCalendarView: setView } = useUiStore();

    const isWalkerOrTrainer = currentUser?.role === UserRole.PASSEADOR || currentUser?.role === UserRole.ADESTRADOR;
    const term = isWalkerOrTrainer ? 'Passeio' : 'Sessão';
    const googleCalendarEvents: CalendarEvent[] = []; // Mocked, assuming integration is not fully implemented
    
    const [currentDate, setCurrentDate] = useState(new Date());
    const [previousView, setPreviousView] = useState<'month' | 'week' | null>(null);
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
    const [selectedDateForNew, setSelectedDateForNew] = useState(new Date());
    const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [reportData, setReportData] = useState<any>(null);
    const [filterClientId, setFilterClientId] = useState<string>('all');

    const holidays = useMemo(() => {
        const year = currentDate.getFullYear();
        // Buscar feriados do ano atual, anterior e próximo para garantir cobertura nas trocas de ano
        return [
            ...getHolidays(year - 1),
            ...getHolidays(year),
            ...getHolidays(year + 1)
        ];
    }, [currentDate.getFullYear()]);

    const filteredAppointments = useMemo(() => {
        if (filterClientId === 'all') {
            return appointments;
        }
        return appointments.filter(app => {
            if (app.client_id === filterClientId) {
                return true;
            }
            if (app.group_id) {
                const group = groups.find(g => g.id === app.group_id);
                if (group && group.client_ids.includes(filterClientId)) {
                    return true;
                }
            }
            return false;
        });
    }, [appointments, filterClientId, groups]);

    const appointmentsByDay = useMemo(() => {
        const map = new Map<string, CalendarEvent[]>();
        // Só incluir feriados se não estiver filtrando por cliente (ou incluir sempre, decisão de UX)
        // Vou incluir sempre para contexto
        const allEvents: CalendarEvent[] = [...filteredAppointments, ...googleCalendarEvents, ...holidays];

        allEvents.forEach(event => {
            const date = isAuraAppointment(event) ? event.date 
                         : isHoliday(event) ? event.date
                         : new Date(event.start.dateTime);
                         
            const dateKey = getLocalDateKey(new Date(date));
            if (!map.has(dateKey)) map.set(dateKey, []);
            map.get(dateKey)!.push(event);
        });
        return map;
    }, [filteredAppointments, googleCalendarEvents, holidays]);

    const handleGenerateReport = (filters: { statuses: any[], startDate: string, endDate: string, clientId: string }) => {
        const { statuses, startDate, endDate, clientId } = filters;
        const start = new Date(startDate.replace(/-/g, '/')); start.setHours(0, 0, 0, 0);
        const end = new Date(endDate.replace(/-/g, '/')); end.setHours(23, 59, 59, 999);
        const filtered = appointments.filter(app => {
            const appDate = new Date(app.date);
            const statusMatch = statuses.length === 0 || statuses.includes(app.status);
            const dateMatch = appDate >= start && appDate <= end;
            const clientMatch = !clientId || app.client_id === clientId || (app.group_id && groups.find(g => g.id === app.group_id)?.client_ids.includes(clientId));
            return statusMatch && dateMatch && clientMatch;
        });
        const summary = filtered.reduce((acc, app) => { acc[app.status] = (acc[app.status] || 0) + 1; return acc; }, {} as { [key: string]: number });
        const details = filtered.map(app => {
            let clientName = 'N/A'; let petName = 'N/A';
            if (app.group_id) { const group = groups.find(g => g.id === app.group_id); clientName = `Grupo: ${group?.name || 'Desconhecido'}`; petName = `${term} de Grupo`; }
            else if (app.client_id) { const client = clients.find(c => c.id === app.client_id); clientName = client?.name || 'Cliente Desconhecido'; if (app.pet_id) { const pet = client?.pets.find(p => p.id === app.pet_id); petName = pet?.name || 'Pet Desconhecido'; } else { petName = app.title; } }
            else { clientName = 'Agendamento Geral'; petName = app.title; }
            return { ...app, clientName, petName };
        }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        setReportData({ summary, details, filters }); setIsFilterModalOpen(false); setIsReportModalOpen(true);
    };

    const handleNavigate = (direction: 'prev' | 'next' | 'today') => {
        if (direction === 'today') { setCurrentDate(new Date()); return; }
        setCurrentDate(prev => {
            const newDate = new Date(prev);
            const increment = direction === 'prev' ? -1 : 1;
            if (view === 'day') newDate.setDate(newDate.getDate() + increment);
            if (view === 'week') newDate.setDate(newDate.getDate() + 7 * increment);
            if (view === 'month') newDate.setMonth(newDate.getMonth() + increment);
            return newDate;
        });
    };
    
    const handleSelectDay = (day: Date) => {
      if (view === 'month' || view === 'week') {
          setPreviousView(view);
      }
      setCurrentDate(day);
      setView('day');
    };

    const handleGoBack = () => {
        if (previousView) {
            setView(previousView);
            setPreviousView(null);
        }
    };

    const handleOpenFormModal = (appointment: Appointment | null, dateForNew?: Date) => {
        setSelectedAppointment(appointment);
        if (!appointment) {
            setSelectedDateForNew(dateForNew || currentDate);
        }
        setIsFormModalOpen(true);
    };

    const handleQuickSchedule = () => {
        const quickScheduleDate = new Date(currentDate);
        const today = new Date();
        const isToday = quickScheduleDate.toDateString() === today.toDateString();

        if (isToday) {
            const now = new Date();
            // Round up to the next 15-minute interval. `setHours` handles minute/hour/day rollovers.
            const roundedMinutes = Math.ceil(now.getMinutes() / 15) * 15;
            quickScheduleDate.setHours(now.getHours(), roundedMinutes, 0, 0);
        } else {
            // For any other day (past or future), default to a sensible morning time
            quickScheduleDate.setHours(9, 0, 0, 0);
        }
        
        handleOpenFormModal(null, quickScheduleDate);
    };
    
    const handleEventClick = (event: CalendarEvent) => { 
        if (isHoliday(event)) return; // Feriados não são clicáveis
        setSelectedEvent(event); 
        setIsDetailsModalOpen(true); 
    };
    const handleEditFromDetails = (appointment: Appointment) => { setIsDetailsModalOpen(false); setTimeout(() => { handleOpenFormModal(appointment); }, 150); };
    const handleQuickSave = (appointment: Omit<Appointment, 'user_id' | 'id'> & { id?: string }) => onSaveAppointment(appointment);

    const renderView = () => {
        switch (view) {
            case 'month': return <MonthView currentDate={currentDate} appointmentsByDay={appointmentsByDay} onSelectDay={handleSelectDay} />;
            case 'week': return <WeekView currentDate={currentDate} appointmentsByDay={appointmentsByDay} onSelectDay={handleSelectDay} onEventClick={handleEventClick} />;
            case 'day': return <DayView currentDate={currentDate} appointmentsByDay={appointmentsByDay} onEventClick={handleEventClick} onSave={handleQuickSave} />;
            default: return null;
        }
    };

    const getWeekDays = (date: Date): Date[] => { const startOfWeek = new Date(date); startOfWeek.setDate(startOfWeek.getDate() - date.getDay()); const week = Array.from({length: 7}, (_, i) => { const day = new Date(startOfWeek); day.setDate(day.getDate() + i); return day; }); return week; };
    
    const getHeaderText = () => {
        if (view === 'day') return currentDate.toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        if (view === 'week') { const start = getWeekDays(currentDate)[0], end = getWeekDays(currentDate)[6]; return `${start.toLocaleDateString('pt-BR', {month: 'short', day: 'numeric'})} - ${end.toLocaleDateString('pt-BR', {month: 'short', day: 'numeric', year: 'numeric'})}`; }
        return currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    };

    return (<div className="space-y-6 animate-fade-in"><div className="flex flex-col md:flex-row justify-between items-center gap-4"><div className="flex items-center gap-4">
    {view === 'day' && previousView && (
        <button onClick={handleGoBack} className="flex items-center gap-1 bg-gray-800 rounded-lg p-2 text-gray-300 hover:text-white hover:bg-gray-700 transition-colors">
            <ChevronLeftIcon className="w-5 h-5"/>
            <span className="text-sm font-semibold">Voltar</span>
        </button>
    )}
    <div className="flex items-center bg-gray-800 rounded-lg"><button onClick={() => handleNavigate('prev')} className="p-2 text-gray-300 hover:text-white"><ChevronLeftIcon className="w-6 h-6"/></button><button onClick={() => handleNavigate('today')} className="px-4 py-2 text-sm font-semibold text-white hover:bg-gray-700">Hoje</button><button onClick={() => handleNavigate('next')} className="p-2 text-gray-300 hover:text-white"><ChevronRightIcon className="w-6 h-6"/></button></div><h2 className="text-xl font-bold text-white capitalize hidden sm:block">{getHeaderText()}</h2></div><div className="flex flex-wrap items-center justify-center md:justify-end gap-2"><select value={filterClientId} onChange={e => setFilterClientId(e.target.value)} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"><option value="all">Todos os Clientes</option>{clients.sort((a, b) => a.name.localeCompare(b.name)).map(client => (<option key={client.id} value={client.id}>{client.name}</option>))}</select><div className="bg-gray-800 p-1 rounded-lg flex items-center text-sm">{(['month', 'week', 'day'] as const).map(v => (<button key={v} onClick={() => setView(v)} className={`px-3 py-1 rounded-md font-semibold transition-colors ${view === v ? 'bg-red-500 text-black' : 'text-gray-300'}`}>{v === 'month' ? 'Mês' : v === 'week' ? 'Semana' : 'Dia'}</button>))}</div><button onClick={() => setIsFilterModalOpen(true)} className="flex items-center gap-2 bg-gray-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"><ReportsIcon className="w-5 h-5"/><span className="hidden sm:inline">Relatório</span></button><button onClick={handleQuickSchedule} className="flex items-center gap-2 bg-gray-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"><ClockIcon className="w-5 h-5" /><span className="hidden sm:inline">Agendar Rápido</span><span className="sm:hidden">Rápido</span></button><button onClick={() => handleOpenFormModal(null)} className="flex items-center gap-2 bg-red-500 text-black font-bold py-2 px-4 rounded-lg hover:bg-red-400 transition-colors"><PlusIcon className="w-5 h-5"/><span>Agendar</span></button></div></div><h2 className="text-xl font-bold text-white capitalize sm:hidden text-center">{getHeaderText()}</h2><div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">{renderView()}</div><AppointmentFormModal isOpen={isFormModalOpen} onClose={() => setIsFormModalOpen(false)} appointment={selectedAppointment} selectedDate={selectedDateForNew}/><AppointmentDetailsModal isOpen={isDetailsModalOpen} onClose={() => setIsDetailsModalOpen(false)} event={selectedEvent} onEdit={handleEditFromDetails} onDelete={onDeleteAppointment} /><FilterModal isOpen={isFilterModalOpen} onClose={() => setIsFilterModalOpen(false)} onGenerate={handleGenerateReport} clients={clients} />{reportData && (<ReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} reportId="calendar-report" title={`Relatório (${new Date(reportData.filters.startDate.replace(/-/g, '/')).toLocaleDateString('pt-BR')} a ${new Date(reportData.filters.endDate.replace(/-/g, '/')).toLocaleDateString('pt-BR')})${reportData.filters.clientId ? ` - ${clients.find(c => c.id === reportData.filters.clientId)?.name || 'Cliente'}` : ''}`}><ReportContent reportData={reportData} /></ReportModal>)}</div>);
};

export default React.memo(AppointmentCalendar);
