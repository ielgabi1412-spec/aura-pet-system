// import { Plan, Client, Appointment, PlanFrequency, AppointmentStatus, ClientStatus, Pet } from '../types';

// export const generateSamplePlans = (userId: string): Omit<Plan, 'id'>[] => [
//     { userId, name: 'Plano Mensal Exemplo', price: 350, frequency: PlanFrequency.MONTHLY, sessionsPerFrequency: 12, notes: 'Ideal para um acompanhamento completo e contínuo.' },
//     { userId, name: 'Plano Semanal Exemplo', price: 100, frequency: PlanFrequency.WEEKLY, sessionsPerFrequency: 3, notes: 'Perfeito para reforços e manutenções.' },
//     { userId, name: 'Sessão Avulsa', price: 40, frequency: PlanFrequency.SINGLE, sessionsPerFrequency: 1, notes: 'Para necessidades pontuais ou experimentação.' },
// ];

// export const generateSampleClients = (userId: string, planIds: string[]): Omit<Client, 'id' | 'createdAt'>[] => [
//     {
//         userId,
//         name: 'Carlos Silva',
//         contact: 'carlos.sample@email.com',
//         planId: planIds[0], // Mensal
//         pets: [{
//             id: 'pet-sample-1', name: 'Thor', breed: 'Labrador', size: 'Grande', weight: 30,
//             behavior: 'Amigável e ativo', age: 3, notes: 'Gosta de buscar a bolinha.'
//         }],
//         notes: 'Cliente novo, muito engajado.',
//         discount: { type: 'fixed', value: 0 },
//         status: ClientStatus.ACTIVE,
//     },
//     {
//         userId,
//         name: 'Fernanda Lima',
//         contact: 'fernanda.sample@email.com',
//         planId: planIds[1], // Semanal
//         pets: [{
//             id: 'pet-sample-2', name: 'Misty', breed: 'Poodle', size: 'Pequeno', weight: 4,
//             behavior: 'Calma e um pouco tímida', age: 5, notes: 'Prefere brinquedos com pena.'
//         }],
//         notes: '',
//         discount: { type: 'percentage', value: 5 },
//         status: ClientStatus.ACTIVE,
//     }
// ];

// export const generateSampleAppointments = (userId: string, clients: (Omit<Client, 'createdAt'> & {id: string; createdAt: Date})[]): Omit<Appointment, 'id'>[] => {
//     const today = new Date();
//     const client1 = clients[0];
//     const client2 = clients[1];

//     return [
//         {
//             userId,
//             title: client1.pets[0].name,
//             date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2, 10, 0),
//             clientId: client1.id,
//             petId: client1.pets[0].id,
//             status: AppointmentStatus.PENDING,
//             observation: 'Primeira aula de adestramento.'
//         },
//         {
//             userId,
//             title: client2.pets[0].name,
//             date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 14, 0),
//             clientId: client2.id,
//             petId: client2.pets[0].id,
//             status: AppointmentStatus.COMPLETED,
//             observation: 'Sessão de grooming completa. Pelo ficou ótimo.'
//         }
//     ];
// };
// This file is not used. Sample data is located in /lib/sampleData.ts
export {};