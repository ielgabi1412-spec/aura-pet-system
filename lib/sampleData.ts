

import { supabase } from './supabaseClient';
// FIX: Add PlanCategory to the import list to be used in getLocalSampleData.
// FIX: Import 'NotificationType' from '../types' to resolve 'Cannot find name' errors.
import { PlanFrequency, AppointmentStatus, RecurrenceFrequency, ClientStatus, User, UserRole, Client, Plan, Appointment, Group, Pet, Notification, PlanCategory, NotificationType } from '../types';
import { generateUUID } from './utils';

// FIX: Wrap the entire script in an exported function `getLocalSampleData` and add a return statement.
export const getLocalSampleData = (role: UserRole = UserRole.ADESTRADOR): {
    user: User,
    clients: Client[],
    plans: Plan[],
    appointments: Appointment[],
    groups: Group[],
    notifications: Notification[],
    plan_categories: PlanCategory[]
} => {
    // Helper to add days to a date
    const addDays = (date: Date, days: number): Date => {
        const result = new Date(date);
        result.setDate(result.getDate() + days);
        return result;
    };
    
    const generateAppointments = (
        userId: string,
        clients: (Client & { id: string; pets: Pet[] })[],
        plans: (Plan & { id: string })[],
        term: 'Sessão' | 'Passeio' = 'Sessão'
    ): Appointment[] => {
    
        const appointmentsToCreate: (Omit<Appointment, 'id' | 'user_id'> & { date: Date })[] = [];
        const today = new Date();
        const year = today.getFullYear();
        const startOfYear = new Date(year, 0, 1);
        const endOfYear = new Date(year, 11, 31);
        
        clients.forEach(client => {
            if (!client.pets[0] || client.status === ClientStatus.INACTIVE) return;
    
            const pet = client.pets[0];
            const seriesId = `series-${generateUUID()}`;
            
            let recurrenceConfig: { days: number[], time: string, recurrenceDef: any } | null = null;
            
            const plan = plans.find(p => p.id === client.plan_id);
            if (plan) {
                if (plan.name.includes('Ouro Mensal')) {
                    recurrenceConfig = { days: [1, 2, 3, 4], time: '14:00', recurrenceDef: { frequency: RecurrenceFrequency.CUSTOM, days_of_week: [1, 2, 3, 4], end_date: endOfYear } };
                } else if (plan.name.includes('Prata Mensal')) {
                    recurrenceConfig = { days: [2, 4], time: '10:00', recurrenceDef: { frequency: RecurrenceFrequency.CUSTOM, days_of_week: [2, 4], end_date: endOfYear } };
                } else if (plan.name.includes('Bronze Semanal')) {
                    recurrenceConfig = { days: [1, 3], time: '16:00', recurrenceDef: { frequency: RecurrenceFrequency.CUSTOM, days_of_week: [1, 3], end_date: endOfYear } };
                }
            } else if (client.name === 'Eduarda Lima') { // Special case for client without plan
                recurrenceConfig = { days: [5], time: '15:00', recurrenceDef: { frequency: RecurrenceFrequency.WEEKLY, end_date: endOfYear } };
            }
            
            if (recurrenceConfig) {
                let currentDate = new Date(startOfYear);
                while (currentDate <= endOfYear) {
                    const dayOfWeek = currentDate.getDay();
                    if (recurrenceConfig.days.includes(dayOfWeek)) {
                        const [hour, minute] = recurrenceConfig.time.split(':').map(Number);
                        const appDate = new Date(currentDate);
                        appDate.setHours(hour, minute, 0, 0);
                        
                        let status: AppointmentStatus = AppointmentStatus.PENDING;
    
                        // If the client is traveling, create the appointment with 'Traveling' status
                        if (client.status === ClientStatus.TRAVELING && client.travel_start_date && client.travel_end_date) {
                             const travelStart = new Date(client.travel_start_date);
                             const travelEnd = new Date(client.travel_end_date);
                             travelStart.setHours(0,0,0,0);
                             travelEnd.setHours(23,59,59,999);
                             if (appDate >= travelStart && appDate <= travelEnd) {
                                  status = AppointmentStatus.TRAVELING;
                             }
                        }
    
                        const todayStart = new Date();
                        todayStart.setHours(0, 0, 0, 0);
    
                        if(status !== AppointmentStatus.TRAVELING){
                            status = appDate < todayStart ? AppointmentStatus.COMPLETED : AppointmentStatus.PENDING;
                        }
    
                        const appToAdd: Omit<Appointment, 'id'|'user_id'> = {
                            title: `${term} com ${pet.name}`, 
                            date: appDate, 
                            client_id: client.id, 
                            pet_id: pet.id, 
                            status: status, 
                            series_id: seriesId, 
                            recurrence: recurrenceConfig.recurrenceDef 
                        };
    
                        appointmentsToCreate.push(appToAdd);
                    }
                    currentDate.setDate(currentDate.getDate() + 1);
                }
            }
        });
        
        return appointmentsToCreate.map(app => ({
            ...app,
            id: `demo-app-${generateUUID()}`,
            user_id: userId,
        }));
    };
    
    const term = role === UserRole.PASSEADOR ? 'Passeio' : 'Sessão';

    const user: User = {
        id: 'demo-user-123',
        name: 'Profissional Demo',
        email: 'demo@aurapet.com',
        role: role,
        phone: '(11) 98765-4321',
        business_name: 'Aura Pet Demo',
        professional_title: role,
        calendar_default_view: 'month',
        appointment_default_duration: 60,
        portal_welcome_message: `Bem-vindo(a) ao seu portal de cliente! Aqui você pode gerenciar suas informações, agendamentos e planos.`,
    };

    const samplePlanCategories: PlanCategory[] = [
        { id: 'cat-01', user_id: user.id, name: 'Adestramento' },
        { id: 'cat-02', user_id: user.id, name: 'Passeios' },
    ];
    
    const samplePlans: Plan[] = [
        { id: 'plan-1', user_id: user.id, name: 'Ouro Mensal', price: 680, frequency: PlanFrequency.MONTHLY, sessions_per_frequency: 16, notes: 'Ideal para filhotes e casos complexos.', session_duration: 60, price_per_session: 42.50, category_id: 'cat-01' },
        { id: 'plan-2', user_id: user.id, name: 'Prata Mensal', price: 380, frequency: PlanFrequency.MONTHLY, sessions_per_frequency: 8, notes: 'Manutenção de comportamento e socialização.', session_duration: 60, price_per_session: 47.50, category_id: 'cat-01' },
        { id: 'plan-3', user_id: user.id, name: 'Bronze Semanal', price: 100, frequency: PlanFrequency.WEEKLY, sessions_per_frequency: 2, session_duration: 60, price_per_session: 50.00, category_id: 'cat-01' },
        { id: 'plan-4', user_id: user.id, name: 'Sessão Avulsa', price: 60, frequency: PlanFrequency.SINGLE, sessions_per_frequency: 1, session_duration: 60, price_per_session: 60.00 },
        { id: 'plan-5', user_id: user.id, name: 'Passeio Diário Mensal', price: 500, frequency: PlanFrequency.MONTHLY, sessions_per_frequency: 20, notes: 'Passeios diários de Seg-Sex para cães com muita energia.', session_duration: 45, price_per_session: 25.00, category_id: 'cat-02' },
    ];
    
    const sampleClients: Client[] = [
        { id: 'demo-client-1', user_id: user.id, name: 'Ana Silva', phone: '(11) 91234-5678', email: 'ana.silva@example.com', plan_id: 'plan-2', pets: [{ id: 'pet-1', name: 'Max', breed: 'Golden Retriever', size: 'Grande', weight: 32, behavior: 'Amigável, mas ansioso com outros cães.', age: 3, birthdate: new Date('2022-05-15').toISOString(), birthdate_unknown: false, notes: 'Alergia a frango.' }], notes: '', created_at: addDays(new Date(), -150), status: ClientStatus.ACTIVE, discount: 10, portal_editing_enabled: true, address_street: 'Rua das Flores', address_number: '123', address_city: 'São Paulo' },
        { id: 'demo-client-2', user_id: user.id, name: 'Bruno Costa', phone: '(21) 98765-4321', email: 'bruno.costa@example.com', plan_id: 'plan-1', pets: [{ id: 'pet-2', name: 'Bella', breed: 'Buldogue Francês', size: 'Pequeno', weight: 11, behavior: 'Teimosa, mas aprende rápido com petiscos.', age: 1, birthdate: new Date('2024-01-10').toISOString(), birthdate_unknown: false, notes: '' }], notes: 'Pagamento sempre no dia 10.', created_at: addDays(new Date(), -90), status: ClientStatus.ACTIVE, portal_editing_enabled: true },
        { id: 'demo-client-3', user_id: user.id, name: 'Carla Dias', phone: '(31) 99876-5432', email: 'carla.dias@example.com', plan_id: 'plan-3', pets: [{ id: 'pet-3', name: 'Thor', breed: 'Pastor Alemão', size: 'Grande', weight: 38, behavior: 'Protetor e inteligente. Reativo a motos.', age: 5, birthdate_unknown: true, notes: '' }], notes: '', created_at: addDays(new Date(), -200), status: ClientStatus.ACTIVE, portal_editing_enabled: false },
        { id: 'demo-client-4', user_id: user.id, name: 'Eduarda Lima', phone: '(41) 98765-1234', email: 'eduarda.lima@example.com', plan_id: null, pets: [{ id: 'pet-4', name: 'Luna', breed: 'SRD (Sem Raça Definida)', size: 'Médio', weight: 18, behavior: 'Medrosa com barulhos altos.', age: 2, birthdate: new Date('2023-03-20').toISOString(), birthdate_unknown: false, notes: '' }], notes: 'Cliente de aulas avulsas.', created_at: addDays(new Date(), -45), status: ClientStatus.ACTIVE },
        { id: 'demo-client-5', user_id: user.id, name: 'Fernando Martins', phone: '(51) 91234-9876', email: 'fernando.martins@example.com', plan_id: 'plan-2', pets: [{ id: 'pet-5', name: 'Fred', breed: 'Poodle', size: 'Pequeno', weight: 7, behavior: 'Latido excessivo para visitas.', age: 6, birthdate: new Date('2019-08-05').toISOString(), birthdate_unknown: false, notes: '' }], notes: '', created_at: addDays(new Date(), -300), status: ClientStatus.INACTIVE },
        { id: 'demo-client-6', user_id: user.id, name: 'Juliana Pereira', phone: '(61) 99876-4321', email: 'juliana.pereira@example.com', plan_id: 'plan-5', pets: [{ id: 'pet-6', name: 'Zeca', breed: 'Beagle', size: 'Médio', weight: 15, behavior: 'Muito energético, puxa a guia.', age: 2, birthdate: new Date('2023-06-12').toISOString(), birthdate_unknown: false, notes: '' }], notes: '', created_at: addDays(new Date(), -60), status: ClientStatus.TRAVELING, travel_start_date: addDays(new Date(), -2), travel_end_date: addDays(new Date(), 10) },
    ];
    
    const sampleGroups: Group[] = [
        { id: 'group-1', user_id: user.id, name: 'Turma da Manhã', client_ids: [sampleClients[0].id, sampleClients[2].id] },
        { id: 'group-2', user_id: user.id, name: 'Socialização de Filhotes', client_ids: [sampleClients[1].id] }
    ];
    
    const sampleNotifications: Notification[] = [
        { id: 'notif-1', user_id: user.id, client_id: sampleClients[0].id, type: NotificationType.PROFILE_UPDATE, title: 'Atualização de Perfil', message: `${sampleClients[0].name} atualizou suas informações de contato.`, is_read: false, created_at: addDays(new Date(), -1) },
        { id: 'notif-2', user_id: user.id, client_id: sampleClients[5].id, type: NotificationType.TRAVEL_ADDED, title: 'Viagem Agendada', message: `${sampleClients[5].name} agendou um período de viagem.`, is_read: true, created_at: addDays(new Date(), -3) },
        { id: 'notif-3', user_id: user.id, client_id: sampleClients[3].id, type: NotificationType.PLAN_CHANGE_REQUEST, title: 'Solicitação de Plano', message: `${sampleClients[3].name} solicitou uma alteração para o plano Prata Mensal.`, is_read: false, created_at: addDays(new Date(), 0) },
    ];

    const finalAppointments = generateAppointments(user.id, sampleClients, samplePlans, term);

    return {
        user,
        clients: sampleClients,
        plans: samplePlans,
        appointments: finalAppointments,
        groups: sampleGroups,
        notifications: sampleNotifications,
        plan_categories: samplePlanCategories
    };
};