
import React, { useMemo } from 'react';
import { CalendarEvent } from '../../types';
import { useClients, useGroups } from '../../hooks';
import { getStatusColorDot, isAuraAppointment, isHoliday, getLocalDateKey } from './utils';

const daysOfWeek = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const getWeekDays = (date: Date): Date[] => { 
    const startOfWeek = new Date(date); 
    startOfWeek.setDate(startOfWeek.getDate() - date.getDay()); 
    const week = Array.from({length: 7}, (_, i) => { 
        const day = new Date(startOfWeek); 
        day.setDate(day.getDate() + i); 
        return day; 
    }); 
    return week; 
};

export const WeekView: React.FC<{ currentDate: Date, appointmentsByDay: Map<string, CalendarEvent[]>, onSelectDay: (day: Date) => void, onEventClick: (event: CalendarEvent) => void }> = ({ currentDate, appointmentsByDay, onSelectDay, onEventClick }) => {
    const { data: clients = [] } = useClients();
    const { data: groups = [] } = useGroups();
    const weekDays = useMemo(() => getWeekDays(currentDate), [currentDate]);
    
    return (
        <div className="grid grid-cols-1 md:grid-cols-7">
            {weekDays.map((day) => { 
                const dateKey = getLocalDateKey(day);
                const dayAppointments = (appointmentsByDay.get(dateKey) || []).sort((a,b) => {
                    const dateA = isAuraAppointment(a) ? a.date : isHoliday(a) ? a.date : a.start.dateTime;
                    const dateB = isAuraAppointment(b) ? b.date : isHoliday(b) ? b.date : b.start.dateTime;
                    return new Date(dateA).getTime() - new Date(dateB).getTime();
                }); 
                const isToday = new Date().toDateString() === day.toDateString(); 
                
                return (
                    <div 
                        key={dateKey} 
                        onClick={() => onSelectDay(day)} 
                        className={`bg-gray-800 p-3 md:p-2 space-y-2 cursor-pointer border-t-4 ${isToday ? 'border-red-500' : 'border-gray-800'} hover:bg-gray-700/50 min-h-[140px] flex flex-col`}
                    >
                        <div className="flex justify-between items-center">
                            <span className={`text-xs font-bold text-gray-300`}>{daysOfWeek[day.getDay()]}</span>
                            <span className={`text-sm font-bold ${isToday ? 'bg-red-500 text-black rounded-full w-6 h-6 flex items-center justify-center' : 'text-white'}`}>{day.getDate()}</span>
                        </div>
                        <div className="flex-1 space-y-1.5 overflow-y-auto no-scrollbar">
                            {dayAppointments.slice(0, 4).map(event => { 
                                if (isHoliday(event)) {
                                    return (
                                        <div key={event.id} className="text-sm p-1.5 md:text-xs md:p-1 rounded-md bg-cyan-900/40 border border-cyan-500/20 text-cyan-200 truncate">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-bold text-cyan-400">★</span>
                                                <span className="font-medium truncate">{event.title}</span>
                                            </div>
                                        </div>
                                    );
                                } else if (isAuraAppointment(event)) {
                                    const app = event; 
                                    const client = clients.find(c => c.id === app.client_id); 
                                    const pet = client?.pets.find(p => p.id === app.pet_id); 
                                    const group = groups.find(g => g.id === app.group_id); 
                                    const displayName = (pet?.nickname || pet?.name) || group?.name || app.title; 
                                    return (
                                        <div key={app.id} onClick={(e) => { e.stopPropagation(); onEventClick(app); }} className="text-sm p-1.5 md:text-xs md:p-1 rounded-md bg-gray-900 hover:bg-gray-700 transition-colors truncate">
                                            <div className="flex items-center gap-1.5">
                                                <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${getStatusColorDot(app.status)}`}></div>
                                                <span className="text-white font-medium truncate">{displayName}</span>
                                            </div>
                                        </div>
                                    );
                                } else {
                                    return (
                                        <div key={event.id} onClick={(e) => { e.stopPropagation(); onEventClick(event); }} className="text-sm p-1.5 md:text-xs md:p-1 rounded-md bg-blue-900/40 hover:bg-blue-900/70 transition-colors truncate">
                                            <div className="flex items-center gap-1.5">
                                                <div className="w-1.5 h-1.5 rounded-full shrink-0 bg-blue-500"></div>
                                                <span className="text-blue-200 font-medium truncate">{event.summary}</span>
                                            </div>
                                        </div>
                                    );
                                }
                            })}
                            {dayAppointments.length > 4 && (<p className="text-xs text-center text-gray-400 mt-1">+{dayAppointments.length - 4} mais</p>)}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};
