
import React, { useState, useMemo } from 'react';
import { Appointment, AppointmentStatus, RecurrenceFrequency } from '../../types';
import { useAppointments, useClients, useGroups, useSaveAppointment, useDeleteAppointment, useUiStore } from '../../hooks';
import { InfoIcon } from '../icons';
import { Modal } from '../ui/Modal';
import { generateUUID, toLocalISOString, parseLocalDate } from '../../lib/utils';

const daysOfWeek = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

interface AppointmentFormModalProps { isOpen: boolean; onClose: () => void; appointment: Appointment | null; selectedDate: Date; }
export const AppointmentFormModal: React.FC<AppointmentFormModalProps> = ({ isOpen, onClose, appointment, selectedDate }) => {
    const { data: clients = [] } = useClients();
    const { data: groups = [] } = useGroups();
    const { data: appointments = [] } = useAppointments();
    const { mutateAsync: onSaveAppointment } = useSaveAppointment();
    const { mutateAsync: onDeleteAppointment } = useDeleteAppointment();
    const { isGoogleSyncEnabled, showToast } = useUiStore();

    const [type, setType] = useState<'client' | 'group'>('client');
    const [selectedClientId, setSelectedClientId] = useState<string>('');
    const [selectedGroupId, setSelectedGroupId] = useState<string>('');
    const [attendingPetIds, setAttendingPetIds] = useState<string[]>([]);
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [status, setStatus] = useState<AppointmentStatus>(AppointmentStatus.PENDING);
    const [recurrence, setRecurrence] = useState({ frequency: RecurrenceFrequency.NONE, end_date: '', days_of_week: [] as number[] });
    const [updateType, setUpdateType] = useState<'single' | 'future'>('single');
    
    const availablePets = useMemo(() => clients.find(c => c.id === selectedClientId)?.pets || [], [selectedClientId, clients]);
    const availablePetsInGroup = useMemo(() => { if (type !== 'group' || !selectedGroupId) return []; const group = groups.find(g => g.id === selectedGroupId); if (!group) return []; return group.client_ids.flatMap(clientId => { const client = clients.find(c => c.id === clientId); return client ? client.pets.map(pet => ({ ...pet, clientName: client.name })) : []; }); }, [selectedGroupId, groups, clients, type]);

    const isFutureAppointment = useMemo(() => {
        if (!date || !time) return false;
        const [year, month, day] = date.split('-').map(Number);
        const [hour, minute] = time.split(':').map(Number);
        const appointmentDateTime = new Date(year, month - 1, day, hour, minute);
        return appointmentDateTime > new Date();
    }, [date, time]);

    const availableStatuses = useMemo(() => {
        const allStatuses = Object.values(AppointmentStatus).filter(s => s !== AppointmentStatus.TRAVELING);
        if (isFutureAppointment) {
            return allStatuses.filter(s => {
                return s === status || (s !== AppointmentStatus.COMPLETED && s !== AppointmentStatus.IN_PROGRESS);
            });
        }
        return allStatuses;
    }, [isFutureAppointment, status]);

    React.useEffect(() => {
        if (isOpen) {
            const targetDate = appointment ? new Date(appointment.date) : selectedDate;
            setDate(toLocalISOString(targetDate));
            setTime(targetDate.toTimeString().substring(0, 5));
            if (appointment) {
                setType(appointment.group_id ? 'group' : 'client');
                setSelectedClientId(appointment.client_id || '');
                setSelectedGroupId(appointment.group_id || '');
                setAttendingPetIds(appointment.attending_pet_ids || (appointment.pet_id ? [appointment.pet_id] : []));
                setStatus(appointment.status);
                const rec = appointment.recurrence;
                setRecurrence({ frequency: rec?.frequency || RecurrenceFrequency.NONE, end_date: rec?.end_date ? new Date(rec.end_date).toISOString().split('T')[0] : '', days_of_week: rec?.days_of_week || [] });
            } else {
                setType('client'); setSelectedClientId(''); setSelectedGroupId(''); setStatus(AppointmentStatus.PENDING); setRecurrence({ frequency: RecurrenceFrequency.NONE, end_date: '', days_of_week: [] }); setAttendingPetIds([]);
            }
            setUpdateType('single');
        }
    }, [appointment, isOpen, selectedDate]);
    
    React.useEffect(() => { if (type === 'group' && !appointment) { setAttendingPetIds(availablePetsInGroup.map(p => p.id)); } }, [availablePetsInGroup, type, appointment]);
    const handlePetToggle = (petId: string) => { setAttendingPetIds(prev => prev.includes(petId) ? prev.filter(id => id !== petId) : [...prev, petId]); };
    const handleRecurrenceChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const { name, value } = e.target; setRecurrence(prev => ({ ...prev, [name]: value })); };
    const handleDayOfWeekToggle = (dayIndex: number) => { setRecurrence(prev => ({ ...prev, days_of_week: prev.days_of_week.includes(dayIndex) ? prev.days_of_week.filter(d => d !== dayIndex) : [...prev.days_of_week, dayIndex].sort() })); };
    const handleDelete = async () => { if (!appointment) return; if (appointment.series_id && updateType === 'future') { await onDeleteAppointment({ appointmentId: appointment.id, seriesId: appointment.series_id, allFuture: true }); } else { await onDeleteAppointment({ appointmentId: appointment.id }); } onClose(); };
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const [hour, minute] = time.split(':').map(Number);
        const startDate = parseLocalDate(date);
        startDate.setHours(hour, minute);
        
        const getTitle = (clientId?: string, groupId?: string, attendingPetIds?: string[]): string => {
            if (groupId) return groups.find(g => g.id === groupId)?.name || 'Grupo';
            if (clientId) {
                const client = clients.find(c => c.id === clientId);
                if (!client) return 'Agendamento';
                if (attendingPetIds && attendingPetIds.length > 0) {
                    const petNames = attendingPetIds.map(id => {
                        const pet = client.pets.find(p => p.id === id);
                        return pet ? (pet.nickname || pet.name) : null;
                    }).filter(Boolean);
                    if (petNames.length > 0) return petNames.join(', ');
                }
                return client.name;
            }
            return 'Agendamento';
        };
        
        const baseAppointmentData = { 
            status, 
            client_id: type === 'client' ? (selectedClientId || undefined) : undefined, 
            pet_id: type === 'client' && attendingPetIds.length === 1 ? attendingPetIds[0] : undefined,
            group_id: type === 'group' ? (selectedGroupId || undefined) : undefined, 
            attending_pet_ids: attendingPetIds.length > 0 ? attendingPetIds : undefined, 
            observation: appointment?.observation 
        };
        const isRecurring = recurrence.frequency !== RecurrenceFrequency.NONE;

        if (appointment?.series_id && isRecurring && updateType === 'future') {
            const originalRecurrence = appointment.recurrence;
            const recurrenceRuleChanged = !originalRecurrence || originalRecurrence.frequency !== recurrence.frequency || (originalRecurrence.end_date ? new Date(originalRecurrence.end_date).toISOString().split('T')[0] : '') !== recurrence.end_date || JSON.stringify(originalRecurrence.days_of_week?.sort() || []) !== JSON.stringify(recurrence.days_of_week.sort());
            if (!recurrenceRuleChanged) {
                const appointmentsToUpdate = appointments.filter(a => a.series_id === appointment.series_id && new Date(a.date) >= new Date(appointment.date));
                const updatedAppointments = appointmentsToUpdate.map(appToUpdate => {
                    const { user_id, ...appData } = appToUpdate;
                    const isCurrentAppointment = appToUpdate.id === appointment.id;
                    let newStatus = status;
                    if (status === AppointmentStatus.COMPLETED && new Date(appToUpdate.date) > new Date()) {
                        newStatus = AppointmentStatus.PENDING;
                    }
                    return { 
                        ...appData, 
                        ...baseAppointmentData, 
                        date: isCurrentAppointment ? startDate : appToUpdate.date, 
                        title: getTitle(baseAppointmentData.client_id, baseAppointmentData.group_id, baseAppointmentData.attending_pet_ids), 
                        status: newStatus, 
                        recurrence: { ...recurrence, end_date: recurrence.end_date ? new Date(recurrence.end_date.replace(/-/g, '/')) : undefined, }, 
                    };
                });
                await onSaveAppointment(updatedAppointments);
                onClose();
                return;
            }
        }

        const shouldCreateOrUpdateSeries = isRecurring && (!appointment || !appointment.series_id || updateType === 'future');

        if (shouldCreateOrUpdateSeries) {
            if (!recurrence.end_date) {
                showToast('Por favor, defina uma data final para a recorrência.', 'info');
                return;
            }

            const endDate = new Date(recurrence.end_date.replace(/-/g, '/'));
            const maxEndDate = new Date(startDate);
            maxEndDate.setFullYear(maxEndDate.getFullYear() + 2); // 2 years limit

            if (endDate > maxEndDate) {
                showToast('A recorrência não pode exceder 2 anos.', 'info');
                return;
            }
            
            const seriesId = (appointment?.series_id && updateType === 'future') 
                ? appointment.series_id 
                : `series-${generateUUID()}`;
            
            const appointmentsToCreate: (Omit<Appointment, 'user_id' | 'id'> & { id?: string })[] = [];
            let currentDate = new Date(startDate);
            endDate.setHours(23, 59, 59, 999);
            
            const now = new Date();
            now.setHours(23, 59, 59, 999);

            if (appointment && updateType === 'future') {
                await onDeleteAppointment({ appointmentId: appointment.id, seriesId: appointment.series_id, allFuture: true });
            }
            
            const recurrenceForSave = { ...recurrence, end_date: endDate };

            while(currentDate <= endDate) {
                const day = currentDate.getDay();
                let shouldCreate = (recurrence.frequency === RecurrenceFrequency.DAILY && day >= 1 && day <= 5) || (recurrence.frequency === RecurrenceFrequency.WEEKLY && day === startDate.getDay()) || (recurrence.frequency === RecurrenceFrequency.CUSTOM && recurrence.days_of_week.includes(day));
                if (shouldCreate) {
                    const appointmentDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate(), startDate.getHours(), startDate.getMinutes());
                    let finalStatus = status;
                    if (status === AppointmentStatus.COMPLETED && appointmentDate > now) {
                        finalStatus = AppointmentStatus.PENDING;
                    }
                    appointmentsToCreate.push({ ...baseAppointmentData, status: finalStatus, date: appointmentDate, title: getTitle(baseAppointmentData.client_id, baseAppointmentData.group_id, baseAppointmentData.attending_pet_ids), series_id: seriesId, recurrence: recurrenceForSave });
                }
                currentDate.setDate(currentDate.getDate() + 1);
            }

            if (appointment && !appointment.series_id && isRecurring && appointmentsToCreate.length > 0) {
                 appointmentsToCreate[0].id = appointment.id;
            }
            
            await onSaveAppointment(appointmentsToCreate);
        } else {
            const isModifyingSingleInstanceOfSeries = appointment?.series_id && updateType === 'single';
            const originalDate = appointment ? new Date(appointment.date) : null;
            const hasDateOrTimeChanged = originalDate ? startDate.getTime() !== originalDate.getTime() : false;

            // Detach from series if it's a single instance edit and the date/time has changed.
            const shouldDetach = isModifyingSingleInstanceOfSeries && hasDateOrTimeChanged;

             const finalAppointment: Omit<Appointment, 'user_id' | 'id'> & { id?: string, series_id?: string | null, recurrence?: any } = {
                ...baseAppointmentData,
                date: startDate,
                title: getTitle(baseAppointmentData.client_id, baseAppointmentData.group_id, baseAppointmentData.attending_pet_ids),
                // FIX: Send null when detaching so DB clears the value
                series_id: shouldDetach ? null : (isRecurring ? appointment?.series_id : undefined),
                recurrence: shouldDetach ? null : (isRecurring ? { ...recurrence, end_date: recurrence.end_date ? new Date(recurrence.end_date.replace(/-/g, '/')) : undefined, } : undefined)
             };
             if (appointment?.id) {
                finalAppointment.id = appointment.id;
             }
             await onSaveAppointment(finalAppointment);
        }
        onClose();
    };

    return (<Modal isOpen={isOpen} onClose={onClose} title={appointment ? 'Editar Agendamento' : 'Novo Agendamento'}><form onSubmit={handleSubmit} className="space-y-4">{isGoogleSyncEnabled && <div className="bg-blue-500/10 border border-blue-500/30 text-blue-300 text-sm p-3 rounded-lg flex items-center gap-2 animate-fade-in-fast"><InfoIcon className="w-5 h-5 shrink-0" /> Este agendamento será sincronizado com o Google Agenda.</div>}<div className="flex gap-4"><button type="button" onClick={() => setType('client')} className={`w-full py-2 rounded-lg font-semibold transition-colors ${type === 'client' ? 'bg-red-500 text-black' : 'bg-gray-700'}`}>Cliente Individual</button><button type="button" onClick={() => setType('group')} className={`w-full py-2 rounded-lg font-semibold transition-colors ${type === 'group' ? 'bg-red-500 text-black' : 'bg-gray-700'}`}>Grupo</button></div>{type === 'client' ? (<><div><label className="block text-sm font-medium text-gray-300 mb-1">Cliente</label><select value={selectedClientId} onChange={e => {setSelectedClientId(e.target.value); setAttendingPetIds([]);}} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"><option value="">Selecione um cliente</option>{clients.sort((a,b) => a.name.localeCompare(b.name)).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
    {selectedClientId && (
        <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Pet(s)</label>
            {availablePets.length > 0 ? (
                <div className="max-h-40 overflow-y-auto bg-gray-700 border border-gray-600 rounded-lg p-2 space-y-2">
                    {availablePets.map(pet => (
                        <div key={pet.id} className="flex items-center">
                            <input
                                type="checkbox"
                                id={`pet-attend-client-${pet.id}`}
                                checked={attendingPetIds.includes(pet.id)}
                                onChange={() => handlePetToggle(pet.id)}
                                className="w-4 h-4 text-red-600 bg-gray-900 border-gray-500 rounded focus:ring-red-500"
                            />
                            <label htmlFor={`pet-attend-client-${pet.id}`} className="ml-2 text-sm text-white">
                                {pet.nickname || pet.name}
                            </label>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-gray-400 p-2">Este cliente não possui pets cadastrados.</p>
            )}
        </div>
    )}
    </>) : (<><div><label className="block text-sm font-medium text-gray-300 mb-1">Grupo</label><select value={selectedGroupId} onChange={e => setSelectedGroupId(e.target.value)} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"><option value="">Selecione um grupo</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>{selectedGroupId && (<div><label className="block text-sm font-medium text-gray-300 mb-1">Pets Presentes</label><div className="max-h-40 overflow-y-auto bg-gray-700 border border-gray-600 rounded-lg p-2 space-y-2">{availablePetsInGroup.length > 0 ? availablePetsInGroup.map(pet => (<div key={pet.id} className="flex items-center"><input type="checkbox" id={`pet-attend-${pet.id}`} checked={attendingPetIds.includes(pet.id)} onChange={() => handlePetToggle(pet.id)} className="w-4 h-4 text-red-600 bg-gray-900 border-gray-500 rounded focus:ring-red-500"/><label htmlFor={`pet-attend-${pet.id}`} className="ml-2 text-sm text-white">{pet.nickname || pet.name} <span className="text-gray-400 text-xs">({pet.clientName})</span></label></div>)) : <p className="text-sm text-gray-400 p-2">Este grupo não possui pets cadastrados.</p>}</div></div>)}</>)}<div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><div><label className="block text-sm font-medium text-gray-300 mb-1">Data</label><input type="date" value={date} onChange={e => setDate(e.target.value)} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" /></div><div><label className="block text-sm font-medium text-gray-300 mb-1">Hora</label><input type="time" value={time} onChange={e => setTime(e.target.value)} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" /></div></div><div><label className="block text-sm font-medium text-gray-300 mb-1">Status</label><select value={status} onChange={e => setStatus(e.target.value as AppointmentStatus)} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" disabled={status === AppointmentStatus.TRAVELING}>{status === AppointmentStatus.TRAVELING ? <option value={AppointmentStatus.TRAVELING}>Viajando</option> : availableStatuses.map(s => <option key={s} value={s}>{s}</option>)}</select>{isFutureAppointment && (status === AppointmentStatus.COMPLETED || status === AppointmentStatus.IN_PROGRESS) && (<p className="text-xs text-yellow-400 mt-1 flex items-center gap-1"><InfoIcon className="w-3 h-3" /><span>Atenção: O status é incompatível com a data futura.</span></p>)}</div>{appointment?.observation && (<div><label className="block text-sm font-medium text-gray-400 mb-1">Observação do Atendimento</label><div className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-gray-300 text-sm"><p className="whitespace-pre-wrap">{appointment.observation}</p></div></div>)}<fieldset className="border border-gray-600 rounded-lg p-4"><legend className="px-2 text-red-500 font-semibold text-sm">Recorrência</legend><div className="space-y-4"><select name="frequency" value={recurrence.frequency} onChange={handleRecurrenceChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">{Object.values(RecurrenceFrequency).map(f => <option key={f} value={f}>{f}</option>)}</select>{recurrence.frequency !== RecurrenceFrequency.NONE && (<>{recurrence.frequency === RecurrenceFrequency.CUSTOM && (<div className="flex justify-around items-center bg-gray-700 p-2 rounded-lg">{daysOfWeek.map((day, index) => (<button type="button" key={day} onClick={() => handleDayOfWeekToggle(index)} className={`w-8 h-8 rounded-full font-bold text-xs transition-colors ${recurrence.days_of_week.includes(index) ? 'bg-red-500 text-black' : 'bg-gray-600 hover:bg-gray-500'}`}>{day[0]}</button>))}</div>)}<div><label className="block text-sm font-medium text-gray-300 mb-1">Data Final da Recorrência</label><input type="date" name="end_date" value={recurrence.end_date} onChange={handleRecurrenceChange} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" /></div></>)}</div></fieldset>{appointment?.series_id && (<fieldset className="border border-gray-600 rounded-lg p-4"><legend className="px-2 text-gray-300 font-semibold text-sm">Opções de Edição</legend><div className="flex gap-4"><label className="flex items-center gap-2"><input type="radio" name="updateType" value="single" checked={updateType === 'single'} onChange={() => setUpdateType('single')} className="w-4 h-4 text-red-600 bg-gray-900 border-gray-500 focus:ring-red-500"/>Apenas este</label><label className="flex items-center gap-2"><input type="radio" name="updateType" value="future" checked={updateType === 'future'} onChange={() => setUpdateType('future')} className="w-4 h-4 text-red-600 bg-gray-900 border-gray-500 focus:ring-red-500"/>Este e os futuros</label></div></fieldset>)}<div className="flex justify-between items-center pt-4"><div>{appointment && (<button type="button" onClick={handleDelete} className="bg-transparent text-red-500 font-bold py-2 px-6 rounded-lg hover:bg-red-500/10 transition-colors">Excluir</button>)}</div><div className="flex gap-4"><button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">Cancelar</button><button type="submit" className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 transition-colors">Salvar</button></div></div></form></Modal>);
};
