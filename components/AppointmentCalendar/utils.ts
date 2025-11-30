
import { Appointment, CalendarEvent, AppointmentStatus, HolidayEvent } from '../../types';
import { toLocalISOString } from '../../lib/utils';

export function isAuraAppointment(event: CalendarEvent): event is Appointment {
    return (event as Appointment).status !== undefined;
}

export function isHoliday(event: CalendarEvent): event is HolidayEvent {
    return (event as any).source === 'holiday';
}

// Returns a date string (YYYY-MM-DD) based on the local time of the date object,
// avoiding UTC shifts that cause dates to appear on the wrong day in western hemispheres.
export const getLocalDateKey = (date: Date): string => {
    return toLocalISOString(date);
};

export const getStatusColorDot = (status: AppointmentStatus) => { 
    switch(status) { 
        case AppointmentStatus.COMPLETED: return 'bg-green-500'; 
        case AppointmentStatus.PENDING: return 'bg-yellow-500'; 
        case AppointmentStatus.IN_PROGRESS: return 'bg-blue-500'; 
        case AppointmentStatus.CANCELLED: return 'bg-red-500'; 
        case AppointmentStatus.TRAVELING: return 'bg-purple-500'; 
        default: return 'bg-gray-500'; 
    } 
};

export const getStatusTextBgClass = (status: AppointmentStatus) => { 
    switch (status) { 
        case AppointmentStatus.COMPLETED: return 'bg-green-500/20 text-green-400'; 
        case AppointmentStatus.PENDING: return 'bg-yellow-500/20 text-yellow-400'; 
        case AppointmentStatus.IN_PROGRESS: return 'bg-blue-500/20 text-blue-400'; 
        case AppointmentStatus.CANCELLED: return 'bg-red-500/20 text-red-400'; 
        case AppointmentStatus.TRAVELING: return 'bg-purple-500/20 text-purple-400'; 
        default: return 'bg-gray-500/20 text-gray-400'; 
    } 
};

export const getStatusTextColorClass = (status: AppointmentStatus) => { 
    switch (status) { 
        case AppointmentStatus.COMPLETED: return 'text-green-400'; 
        case AppointmentStatus.PENDING: return 'text-yellow-400'; 
        case AppointmentStatus.IN_PROGRESS: return 'text-blue-400'; 
        case AppointmentStatus.CANCELLED: return 'text-red-400'; 
        case AppointmentStatus.TRAVELING: return 'text-purple-400'; 
        default: return 'text-gray-400'; 
    } 
};
