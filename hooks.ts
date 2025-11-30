import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './services/api';
import { User, Client, Plan, Appointment, Group, PlanCategory, StaffMember, StaffPermissions, PlanChangeRequest, Notification } from './types';
import { getLocalSampleData } from './lib/sampleData';

// --- Auth Store ---
interface AuthState {
    currentUser: User | null;
    authState: 'loading' | 'landing' | 'auth' | 'loggedIn' | 'loggingOut';
    authView: 'login' | 'register';
    isDemoMode: boolean;
    demoData: ReturnType<typeof getLocalSampleData> | null;
    setCurrentUser: (user: User | null) => void;
    setAuthState: (state: AuthState['authState']) => void;
    setAuthView: (view: 'login' | 'register') => void;
    loginDemo: () => void;
    logout: () => void;
    updateDemoData: (updater: (data: ReturnType<typeof getLocalSampleData>) => void) => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            currentUser: null,
            authState: 'loading',
            authView: 'login',
            isDemoMode: false,
            demoData: null,
            setCurrentUser: (user) => set({ currentUser: user }),
            setAuthState: (state) => set({ authState: state }),
            setAuthView: (view) => set({ authView: view }),
            loginDemo: () => {
                const sampleData = getLocalSampleData();
                set({ currentUser: sampleData.user, authState: 'loggedIn', isDemoMode: true, demoData: sampleData });
            },
            logout: () => {
                set({ currentUser: null, authState: 'landing', isDemoMode: false, demoData: null });
                localStorage.removeItem('aura-pet-store'); // Clear persistence explicitly on logout
            },
            updateDemoData: (updater) => set((state) => {
                if (!state.demoData) return state;
                // Create a shallow copy of the demoData container
                const newData = { ...state.demoData };
                // Run the updater which should strictly modify properties by assignment or replacement
                updater(newData);
                return { demoData: newData };
            }),
        }),
        {
            name: 'aura-pet-store',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({ 
                currentUser: state.currentUser, 
                isDemoMode: state.isDemoMode, 
                demoData: state.demoData,
                authState: state.authState === 'loggedIn' ? 'loggedIn' : 'landing' 
            }),
        }
    )
);

// --- UI Store ---
interface UiState {
    view: string;
    viewHistory: string[];
    toasts: { id: string; message: string; type: 'success' | 'info' | 'reminder' | 'error' }[];
    isGoogleSyncEnabled: boolean;
    calendarView: 'month' | 'week' | 'day';
    pendingAction: { type: 'OPEN_CLIENT'; clientId: string; tab?: 'personal' | 'address' | 'pets' | 'portal' } | null;
    setView: (view: string) => void;
    setCalendarView: (view: 'month' | 'week' | 'day') => void;
    goBack: () => void;
    showToast: (message: string, type?: 'success' | 'info' | 'reminder' | 'error') => void;
    closeToast: (id: string) => void;
    setIsGoogleSyncEnabled: (enabled: boolean) => void;
    setPendingAction: (action: UiState['pendingAction']) => void;
}

const generateUUID = () => Math.random().toString(36).substring(2, 15);

export const useUiStore = create<UiState>((set, get) => ({
    view: 'dashboard',
    viewHistory: [],
    toasts: [],
    isGoogleSyncEnabled: false,
    calendarView: 'month',
    pendingAction: null,
    setView: (view) => set((state) => ({ view, viewHistory: [...state.viewHistory, state.view] })),
    setCalendarView: (view) => set({ calendarView: view }),
    goBack: () => set((state) => {
        const newHistory = [...state.viewHistory];
        const prevView = newHistory.pop();
        return { view: prevView || 'dashboard', viewHistory: newHistory };
    }),
    showToast: (message, type = 'info') => set((state) => ({ toasts: [...state.toasts, { id: generateUUID(), message, type }] })),
    closeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
    setIsGoogleSyncEnabled: (enabled) => set({ isGoogleSyncEnabled: enabled }),
    setPendingAction: (action) => set({ pendingAction: action }),
}));

const showToast = (msg: string, type: 'success' | 'info' | 'reminder' | 'error' = 'info') => {
    useUiStore.getState().showToast(msg, type);
};

// --- Data Hooks ---

const useDemoData = () => useAuthStore(state => state.isDemoMode);

export const useClients = () => {
    const isDemo = useDemoData();
    return useQuery({
        queryKey: ['clients'],
        queryFn: async () => {
            if (isDemo) {
                const data = useAuthStore.getState().demoData?.clients || [];
                return data.map(c => ({
                    ...c, 
                    created_at: new Date(c.created_at),
                    travel_start_date: c.travel_start_date ? new Date(c.travel_start_date) : undefined,
                    travel_end_date: c.travel_end_date ? new Date(c.travel_end_date) : undefined,
                    updated_by_client_at: c.updated_by_client_at ? new Date(c.updated_by_client_at) : undefined
                }));
            }
            return api.clients.list();
        },
    });
};

export const useAppointments = () => {
    const isDemo = useDemoData();
    return useQuery({
        queryKey: ['appointments'],
        queryFn: async () => {
            if (isDemo) {
                const data = useAuthStore.getState().demoData?.appointments || [];
                return data.map(a => ({
                    ...a, 
                    date: new Date(a.date),
                    recurrence: a.recurrence ? {
                        ...a.recurrence,
                        end_date: a.recurrence.end_date ? new Date(a.recurrence.end_date) : undefined
                    } : undefined
                }));
            }
            const data = await api.appointments.list();
            return data.map((a: any) => ({...a, date: new Date(a.date)})); 
        },
    });
};

export const usePlans = () => {
    const isDemo = useDemoData();
    return useQuery({
        queryKey: ['plans'],
        queryFn: async () => {
             if (isDemo) return useAuthStore.getState().demoData?.plans || [];
             return api.plans.list();
        },
    });
};

export const useGroups = () => {
    const isDemo = useDemoData();
    return useQuery({
        queryKey: ['groups'],
        queryFn: async () => {
            if (isDemo) return useAuthStore.getState().demoData?.groups || [];
            return api.groups.list();
        },
    });
};

export const usePlanCategories = () => {
    const isDemo = useDemoData();
    return useQuery({
        queryKey: ['planCategories'],
        queryFn: async () => {
             if (isDemo) return useAuthStore.getState().demoData?.plan_categories || [];
             return api.planCategories.list();
        },
    });
};

export const useStaff = () => {
    const isDemo = useDemoData();
    return useQuery({
        queryKey: ['staff'],
        queryFn: async () => isDemo ? [] : api.staff.list(),
    });
};

export const useNotifications = () => {
    const isDemo = useDemoData();
    return useQuery({
        queryKey: ['notifications'],
        queryFn: async () => {
            if (isDemo) {
                const data = useAuthStore.getState().demoData?.notifications || [];
                return data.map(n => ({...n, created_at: new Date(n.created_at)}));
            }
            const data = await api.notifications.list();
            return data.map((n: any) => ({...n, created_at: new Date(n.created_at)}));
        },
    });
};


// --- Mutation Hooks ---

export const useSaveClient = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    const updateDemoData = useAuthStore(state => state.updateDemoData);

    return useMutation({
        mutationFn: async (client: any) => {
            if (isDemo) {
                updateDemoData((data) => {
                    if (client.id) {
                        const idx = data.clients.findIndex(c => c.id === client.id);
                        if (idx !== -1) {
                            data.clients[idx] = { ...data.clients[idx], ...client };
                            if (client.pets) data.clients[idx].pets = client.pets;
                        }
                    } else {
                        data.clients.push({ ...client, id: `new-client-${Date.now()}`, created_at: new Date() });
                    }
                });
                return;
            }
            if (client.id) await api.clients.update(client);
            else await api.clients.create(client);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['clients'] });
            showToast('Cliente salvo com sucesso!', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useDeleteClient = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    const updateDemoData = useAuthStore(state => state.updateDemoData);

    return useMutation({
        mutationFn: async (id: string) => {
            if (isDemo) {
                updateDemoData((data) => {
                    data.clients = data.clients.filter(c => c.id !== id);
                    data.appointments = data.appointments.filter(a => a.client_id !== id);
                });
                return;
            }
            await api.clients.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['clients'] });
            showToast('Cliente removido.', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useSaveGroup = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    return useMutation({
        mutationFn: async (group: any) => {
            if (isDemo) return;
            if (group.id) await api.groups.update(group);
            else await api.groups.create(group);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['groups'] });
            showToast('Grupo salvo!', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useDeleteGroup = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    return useMutation({
        mutationFn: async (id: string) => {
            if (isDemo) return;
            await api.groups.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['groups'] });
            showToast('Grupo removido.', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useSaveAppointment = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    const updateDemoData = useAuthStore(state => state.updateDemoData);

    return useMutation({
        mutationFn: async (appointmentOrList: any) => {
            if (isDemo) {
                updateDemoData((data) => {
                    const list = Array.isArray(appointmentOrList) ? appointmentOrList : [appointmentOrList];
                    list.forEach(newApp => {
                         if (newApp.id) {
                             const idx = data.appointments.findIndex(a => a.id === newApp.id);
                             if (idx !== -1) data.appointments[idx] = { ...data.appointments[idx], ...newApp };
                         } else {
                             data.appointments.push({ ...newApp, id: `new-app-${Math.random().toString(36).substr(2,9)}` });
                         }
                    });
                });
                return;
            }
            if (Array.isArray(appointmentOrList)) {
                await api.appointments.create(appointmentOrList);
            } else if (appointmentOrList.id) {
                await api.appointments.update(appointmentOrList);
            } else {
                await api.appointments.create(appointmentOrList);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['appointments'] });
            showToast('Agendamento(s) salvo(s)!', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useDeleteAppointment = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    const updateDemoData = useAuthStore(state => state.updateDemoData);

    return useMutation({
        mutationFn: async ({ appointmentId, seriesId, allFuture }: { appointmentId: string, seriesId?: string, allFuture?: boolean }) => {
            if (isDemo) {
                updateDemoData((data) => {
                     if (seriesId && allFuture) {
                         const app = data.appointments.find(a => a.id === appointmentId);
                         if (app) {
                             const date = new Date(app.date);
                             data.appointments = data.appointments.filter(a => !(a.series_id === seriesId && new Date(a.date) >= date));
                         }
                     } else {
                         data.appointments = data.appointments.filter(a => a.id !== appointmentId);
                     }
                });
                return;
            }
            if (seriesId && allFuture) {
                 const appt = queryClient.getQueryData<Appointment[]>(['appointments'])?.find(a => a.id === appointmentId);
                 if (appt) {
                    await api.appointments.deleteSeries(seriesId, new Date(appt.date));
                 }
            } else {
                await api.appointments.delete(appointmentId);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['appointments'] });
            showToast('Agendamento removido.', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useSavePlan = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    return useMutation({
        mutationFn: async (plan: any) => {
             if (isDemo) return;
             if (plan.id) await api.plans.update(plan);
             else await api.plans.create(plan);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['plans'] });
            showToast('Plano salvo.', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useDeletePlan = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    return useMutation({
        mutationFn: async (id: string) => {
            if (isDemo) return;
            await api.plans.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['plans'] });
            showToast('Plano removido.', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useSavePlanCategory = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    return useMutation({
        mutationFn: async (category: any) => {
            if (isDemo) return;
            if (category.id) await api.planCategories.update(category);
            else await api.planCategories.create(category);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['planCategories'] });
            showToast('Categoria salva.', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useDeletePlanCategory = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    return useMutation({
        mutationFn: async (id: string) => {
            if (isDemo) return;
            await api.planCategories.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['planCategories'] });
            showToast('Categoria removida.', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useSaveUser = () => {
    const isDemo = useDemoData();
    return useMutation({
        mutationFn: async (data: Partial<User> & { password?: string }) => {
            if (isDemo) return;
            await api.user.update(data);
        },
        onSuccess: () => showToast('Perfil atualizado!', 'success'),
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useDeleteCurrentUser = () => {
    const { logout } = useAuthStore();
    const isDemo = useDemoData();
    return useMutation({
        mutationFn: async () => {
            if (isDemo) return;
            await api.user.delete();
        },
        onSuccess: () => {
            showToast('Conta excluída.', 'success');
            logout();
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useSendNotification = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    return useMutation({
        mutationFn: async (data: any) => {
            if (isDemo) return;
            await api.notifications.send({
                user_id: useAuthStore.getState().currentUser?.id,
                client_id: data.clientId,
                type: data.type,
                title: 'Notificação',
                message: data.message,
                is_read: false
            });
        },
        onSuccess: () => { }
    });
};

export const useInviteStaff = () => {
    const isDemo = useDemoData();
    return useMutation({
        mutationFn: async (data: any) => {
            if (isDemo) return;
            await api.staff.invite(data);
        },
        onSuccess: () => showToast('Convite enviado!', 'success'),
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useUpdateStaff = () => {
    const isDemo = useDemoData();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: any) => {
            if (isDemo) return;
            await api.staff.update(data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['staff'] });
            showToast('Membro atualizado!', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useDeleteStaff = () => {
    const isDemo = useDemoData();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            if (isDemo) return;
            await api.staff.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['staff'] });
            showToast('Membro removido.', 'success');
        },
        onError: (e: any) => showToast(e.message, 'error'),
    });
};

export const useMarkNotificationRead = () => {
    const queryClient = useQueryClient();
    const isDemo = useDemoData();
    const updateDemoData = useAuthStore(state => state.updateDemoData);

    return useMutation({
        mutationFn: async (id?: string) => {
            if (isDemo) {
                updateDemoData((data) => {
                     // Important: Replace the array with a new array reference to ensure proper reactivity
                     if (id) {
                         data.notifications = data.notifications.map(n => 
                             n.id === id ? { ...n, is_read: true } : n
                         );
                    } else {
                         data.notifications = data.notifications.map(n => ({ ...n, is_read: true }));
                    }
                });
                return; 
            }
            if (id) await api.notifications.markAsRead(id);
            else await api.notifications.markAllAsRead();
        },
        onMutate: async (id?: string) => {
            await queryClient.cancelQueries({ queryKey: ['notifications'] });
            const previousNotifications = queryClient.getQueryData(['notifications']);

            // Optimistically update
            queryClient.setQueryData(['notifications'], (old: any[] | undefined) => {
                if (!old) return [];
                if (id) {
                    return old.map(n => n.id === id ? { ...n, is_read: true } : n);
                } else {
                    return old.map(n => ({ ...n, is_read: true }));
                }
            });

            return { previousNotifications };
        },
        onSuccess: (data, id) => {
             // Explicitly update cache again on success to be sure, especially for demo mode persistence
             queryClient.setQueryData(['notifications'], (old: any[] | undefined) => {
                if (!old) return [];
                if (id) {
                    return old.map(n => n.id === id ? { ...n, is_read: true } : n);
                } else {
                    return old.map(n => ({ ...n, is_read: true }));
                }
            });
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
        },
        onError: (err, newTodo, context) => {
            if (context?.previousNotifications) {
                queryClient.setQueryData(['notifications'], context.previousNotifications);
            }
            console.error("Falha ao marcar notificação como lida:", err);
        }
    });
};

// --- Portal Hooks ---
export const usePortalData = (accessKey: string) => {
    const isDemo = accessKey.startsWith('demo-client-');

    return useQuery({
        queryKey: ['portal', accessKey],
        queryFn: async () => {
            if (isDemo) {
                let demoData = null;
                const stored = localStorage.getItem('aura-pet-store');
                if (stored) {
                    try {
                        const parsed = JSON.parse(stored);
                        if (parsed.state && parsed.state.demoData) {
                            demoData = parsed.state.demoData;
                        }
                    } catch(e) {}
                }
                
                // Safety check: if demoData is corrupted or missing clients, reset it
                if (!demoData || !demoData.clients) {
                    demoData = getLocalSampleData();
                }

                const client = demoData.clients.find((c: Client) => c.id === accessKey);
                if (!client) throw new Error("Cliente de demonstração não encontrado.");
                
                const plan = demoData.plans.find((p: Plan) => p.id === client.plan_id) || null;
                const allPlans = demoData.plans;
                const planCategories = demoData.plan_categories || []; // Mock data should have categories
                
                const appointments = demoData.appointments.filter((a: Appointment) => a.client_id === client.id);
                const user = demoData.user;
                const notifications = demoData.notifications.filter((n: Notification) => n.client_id === client.id);
                
                const hydratedClient = { ...client, created_at: new Date(client.created_at) };
                const hydratedAppointments = appointments.map((a: any) => ({...a, date: new Date(a.date)}));
                const hydratedNotifications = notifications.map((n: any) => ({...n, created_at: new Date(n.created_at)}));

                return { 
                    client: hydratedClient, 
                    user, 
                    plan, 
                    allPlans,
                    planCategories,
                    appointments: hydratedAppointments, 
                    travelPeriods: [],
                    notifications: hydratedNotifications
                };
            }
            
            // Safe data fetching and hydrating wrapper
            const data = await api.portal.getPortalData(accessKey);
            
            // Ensure dates are dates, not strings, handling potential nulls from API/DB
            return {
                ...data,
                // Ensure travelPeriods dates are Date objects, handling potential string/null
                travelPeriods: data.travelPeriods.map(t => ({
                    ...t,
                    start_date: t.start_date ? new Date(t.start_date) : new Date(), // Fallback to current date if invalid/null to prevent crash
                    end_date: t.end_date ? new Date(t.end_date) : new Date()
                }))
            };
        },
        enabled: !!accessKey,
    });
};

export const useUpdateClientFromPortal = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (clientData: Client) => api.portal.updateClient(clientData),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['portal', variables.id] });
            showToast('Dados atualizados com sucesso!', 'success');
        },
        onError: (error: any) => showToast(`Erro: ${error.message}`, 'info'),
    });
};

export const useAddTravelPeriod = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: { clientId: string, startDate: Date, endDate: Date, notes?: string }) => api.portal.addTravelPeriod(data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['portal', variables.clientId] });
            showToast('Período de ausência salvo!', 'success');
        },
        onError: (error: any) => showToast(`Erro: ${error.message}`, 'info'),
    });
};

export const useRequestPlanChange = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: { clientId: string, requestDetails: PlanChangeRequest }) => api.portal.requestPlanChange(data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['portal', variables.clientId] });
            showToast('Solicitação enviada!', 'success');
        },
        onError: (error: any) => showToast(`Erro: ${error.message}`, 'info'),
    });
};

export const useMarkPortalNotificationRead = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: { notificationId: string, clientId: string, accessKey: string }) => {
             if (data.accessKey.startsWith('demo-client-')) {
                 return Promise.resolve();
             }
             return api.portal.markNotificationRead(data.notificationId);
        },
        onMutate: async (data) => {
            await queryClient.cancelQueries({ queryKey: ['portal', data.accessKey] });
            const previousPortalData = queryClient.getQueryData(['portal', data.accessKey]);

            queryClient.setQueryData(['portal', data.accessKey], (oldData: any) => {
                if (!oldData || !oldData.notifications) return oldData;
                return {
                    ...oldData,
                    notifications: oldData.notifications.map((n: any) => 
                        n.id === data.notificationId ? { ...n, is_read: true } : n
                    )
                };
            });

            return { previousPortalData, accessKey: data.accessKey };
        },
        onError: (err, newTodo, context) => {
            if (context?.previousPortalData) {
                queryClient.setQueryData(['portal', context.accessKey], context.previousPortalData);
            }
            console.error("Falha ao marcar notificação (Portal):", err);
        },
        onSettled: (_, __, variables) => {
             if (!variables.accessKey.startsWith('demo-client-')) {
                queryClient.invalidateQueries({ queryKey: ['portal', variables.accessKey] });
             }
        }
    });
};

export const useSendAccessCredentials = () => {
    return useMutation({
        mutationFn: async (data: { email: string, username: string, password: string }) => {
            return api.portal.sendAccessCredentials(data);
        },
    });
};