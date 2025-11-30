
import React, { useMemo } from 'react';
import { CalendarEvent } from '../../types';
import { getStatusColorDot, isAuraAppointment, isHoliday, getLocalDateKey } from './utils';

const daysOfWeek = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const getMonthGridDays = (date: Date): Date[] => {
    const month = date.getMonth(), year = date.getFullYear();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) days.push(new Date(year, month, i - firstDayOfMonth + 1));
    for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i));
    const gridEnd = days.length > 35 ? 42 : 35;
    for (let i = 1; i <= gridEnd - days.length; i++) days.push(new Date(year, month + 1, i));
    return days;
};

export const MonthView: React.FC<{ currentDate: Date, appointmentsByDay: Map<string, CalendarEvent[]>, onSelectDay: (day: Date) => void }> = ({ currentDate, appointmentsByDay, onSelectDay }) => {
    const monthDays = useMemo(() => getMonthGridDays(currentDate), [currentDate]);
    
    return (
        <div className="grid grid-cols-7 border-l border-b border-gray-700">
            <div className="grid grid-cols-7 col-span-7">
                {daysOfWeek.map(day => (
                    <div key={day} className="text-center text-xs font-bold text-red-500 p-2 uppercase tracking-wider bg-gray-900 border-r border-t border-gray-700">
                        <div className="hidden md:block">{day}</div>
                        <div className="md:hidden">{day.slice(0,1)}</div>
                    </div>
                ))}
            </div>
            {monthDays.map((day, index) => { 
                const dateKey = getLocalDateKey(day); 
                const dayAppointments = appointmentsByDay.get(dateKey) || []; 
                const isToday = new Date().toDateString() === day.toDateString(); 
                const isCurrentMonth = day.getMonth() === currentDate.getMonth(); 
                
                return (
                    <div 
                        key={index} 
                        onClick={() => onSelectDay(day)} 
                        className={`border-t border-r border-gray-700 h-24 md:h-28 p-1 md:p-2 flex flex-col cursor-pointer transition-colors duration-200 ${isCurrentMonth ? 'bg-gray-800 hover:bg-gray-700/50' : 'bg-gray-900 text-gray-600 hover:bg-gray-800/50'}`}
                    >
                        <span className={`self-end font-bold text-xs md:text-sm ${isToday ? 'bg-red-500 text-black rounded-full w-5 h-5 md:w-6 md:h-6 flex items-center justify-center' : ''}`}>{day.getDate()}</span>
                        <div className="flex-1 mt-1 space-y-1 overflow-hidden">
                            {dayAppointments.slice(0, 3).map(event => {
                                if (isHoliday(event)) {
                                    return (
                                        <div key={event.id} className="text-xs truncate bg-cyan-900/30 text-cyan-400 rounded px-1 py-0.5" title={`Feriado: ${event.title}`}>
                                            <span className="font-semibold">★ {event.title}</span>
                                        </div>
                                    );
                                }
                                return (
                                    <div key={event.id} className="text-xs truncate" title={isAuraAppointment(event) ? event.title : event.summary}>
                                        <div className="flex items-center gap-1">
                                            <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${isAuraAppointment(event) ? getStatusColorDot(event.status) : 'bg-blue-500'}`}></div>
                                            <span className={`hidden sm:inline ${isCurrentMonth ? 'text-gray-200' : 'text-gray-500'}`}>{isAuraAppointment(event) ? event.title : event.summary}</span>
                                        </div>
                                    </div>
                                );
                            })}
                            {dayAppointments.length > 3 && (<p className="text-xs text-center text-gray-400 mt-1">+{dayAppointments.length - 3} mais</p>)}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};
