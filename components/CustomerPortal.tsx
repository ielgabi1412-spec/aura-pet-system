import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Client, Plan, Appointment, AppointmentStatus, Pet, User, TravelPeriod, PlanChangeRequest, PlanCategory, PlanFrequency, Notification } from '../types';
import { Logo } from './Logo';
import { UserIcon, InfoIcon, EditIcon, CloseIcon, CheckIcon, PlusIcon, DeleteIcon, CalendarIcon, ClipboardList, ChevronLeftIcon, PlaneIcon, WalletIcon, MapPinIcon, TimerIcon, RouteIcon, BellIcon, LockIcon, EyeIcon, EyeOffIcon, MailIcon, ChevronDownIcon } from './icons';
import { DashboardSkeleton } from './Skeletons';
import { useUpdateClientFromPortal, useAddTravelPeriod, useRequestPlanChange, usePortalData, useMarkPortalNotificationRead, useSendAccessCredentials } from '../hooks';
import { getLocalSampleData } from '../lib/sampleData';
import { CategoryFolder } from './ui/CategoryFolder';
import { generateUUID, toLocalISOString, parseLocalDate } from '../lib/utils';


interface CustomerPortalProps {
  accessKey: string;
}

const formatDuration = (seconds: number = 0) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes} min`;
};

interface ToastProps { id: string; message: string; type: 'success' | 'error' | 'info'; onClose: () => void; }
const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
  useEffect(() => { const timer = setTimeout(() => onClose(), 5000); return () => clearTimeout(timer); }, [onClose]);
  const theme = {
    success: { icon: <CheckIcon className="w-5 h-5 text-green-400" />, style: 'border-green-500/50' },
    error: { icon: <CloseIcon className="w-5 h-5 text-red-400" />, style: 'border-red-500/50' },
    info: { icon: <InfoIcon className="w-5 h-5 text-blue-400" />, style: 'border-blue-500/50' },
  };
  return (<div className="fixed bottom-4 right-4 z-[100] animate-slide-in-up"><div className={`flex items-start bg-gray-800 text-white py-3 px-5 rounded-lg shadow-2xl border ${theme[type].style} max-w-sm`}><div className="shrink-0 mr-3 pt-0.5">{theme[type].icon}</div><p className="font-medium text-sm text-gray-200 break-words">{message}</p><button onClick={onClose} className="ml-4 -mr-2 p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors shrink-0"><CloseIcon className="w-5 h-5" /></button></div></div>);
};

const getStatusBadge = (status: AppointmentStatus) => {
    switch (status) {
        case AppointmentStatus.PENDING: return 'bg-yellow-500/20 text-yellow-400';
        case AppointmentStatus.IN_PROGRESS: return 'bg-blue-500/20 text-blue-400';
        case AppointmentStatus.COMPLETED: return 'bg-green-500/20 text-green-400';
        case AppointmentStatus.TRAVELING: return 'bg-purple-500/20 text-purple-400';
        default: return 'bg-gray-500/20 text-gray-400';
    }
}

const RouteMapModal: React.FC<{ appointment: Appointment | null; onClose: () => void }> = ({ appointment, onClose }) => {
    if (!appointment || !appointment.gps_track) return null;

    const routeData = useMemo(() => {
        try {
            const track = JSON.parse(appointment.gps_track);
            if (!Array.isArray(track) || track.length < 2) return null;

            const lats = track.map(p => p.lat);
            const lons = track.map(p => p.lon);
            const minLat = Math.min(...lats);
            const maxLat = Math.max(...lats);
            const minLon = Math.min(...lons);
            const maxLon = Math.max(...lons);
            
            const latRange = maxLat - minLat;
            const lonRange = maxLon - minLon;
            
            if (latRange === 0 && lonRange === 0) return null;
    
            // Create a square bounding box to preserve aspect ratio
            const centerLat = (minLat + maxLat) / 2;
            const centerLon = (minLon + maxLon) / 2;
            const range = Math.max(latRange, lonRange) * 1.2; // 20% padding
    
            if (range <= 0) return null;
    
            const viewboxMinLat = centerLat - range / 2;
            const viewboxMinLon = centerLon - range / 2;

            const points = track.map(p => {
                const x = ((p.lon - viewboxMinLon) / range) * 100;
                const y = 100 - (((p.lat - viewboxMinLat) / range) * 100);
                return `${x},${y}`;
            }).join(' ');

            const gridLines = [];
            const gridSize = 10;
            for (let i = 1; i < gridSize; i++) {
                const pos = (100 / gridSize) * i;
                gridLines.push(<line key={`v-${i}`} x1={pos} y1="0" x2={pos} y2="100" stroke="#4B5563" strokeWidth="0.2" vectorEffect="non-scaling-stroke" />);
                gridLines.push(<line key={`h-${i}`} x1="0" y1={pos} x2="100" y2={pos} stroke="#4B5563" strokeWidth="0.2" vectorEffect="non-scaling-stroke" />);
            }

            return {
                points,
                gridLines,
                start: { 
                    x: ((track[0].lon - viewboxMinLon) / range) * 100, 
                    y: 100 - (((track[0].lat - viewboxMinLat) / range) * 100) 
                },
                end: { 
                    x: ((track[track.length - 1].lon - viewboxMinLon) / range) * 100,
                    y: 100 - (((track[track.length - 1].lat - viewboxMinLat) / range) * 100)
                }
            };

        } catch (e) {
            console.error("Failed to parse GPS track:", e);
            return null;
        }
    }, [appointment.gps_track]);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 animate-fade-in-fast">
            <div className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl border border-gray-700 m-4">
                <div className="flex justify-between items-center p-6 border-b border-gray-700">
                    <h3 className="text-2xl font-bold text-red-500">Rota do Passeio</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors"><CloseIcon className="w-6 h-6" /></button>
                </div>
                <div className="p-6">
                    <p className="text-lg font-semibold text-white">{appointment.title}</p>
                    <p className="text-sm text-gray-400 mb-4">{new Date(appointment.date).toLocaleDateString('pt-BR', { dateStyle: 'long' })}</p>
                    
                    <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden border border-gray-700 relative">
                        {routeData ? (
                            <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
                                {routeData.gridLines}
                                <polyline points={routeData.points} fill="none" stroke="#EF4444" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
                                <circle cx={routeData.start.x} cy={routeData.start.y} r="1.5" fill="#10B981" vectorEffect="non-scaling-stroke" />
                                <circle cx={routeData.end.x} cy={routeData.end.y} r="1.5" fill="#F43F5E" vectorEffect="non-scaling-stroke" />
                            </svg>
                        ) : <p className="flex items-center justify-center h-full text-gray-500">Dados de rota inválidos ou insuficientes.</p>}
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-4 text-center">
                        <div className="bg-gray-700/50 p-3 rounded-lg">
                            <p className="text-sm text-gray-400">Distância</p>
                            <p className="text-xl font-bold text-white">{appointment.gps_distance?.toFixed(2) || 'N/A'} km</p>
                        </div>
                        <div className="bg-gray-700/50 p-3 rounded-lg">
                            <p className="text-sm text-gray-400">Duração</p>
                            <p className="text-xl font-bold text-white">{formatDuration(appointment.gps_duration)}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const CustomerPortal: React.FC<CustomerPortalProps> = ({ accessKey }) => {
  const { data, isLoading, error } = usePortalData(accessKey);
  const [activeView, setActiveView] = useState('dashboard');
  const [isEditing, setIsEditing] = useState(false);
  const [toasts, setToasts] = useState<Omit<ToastProps, 'onClose'>[]>([]);
  const { mutate: updateClient } = useUpdateClientFromPortal();
  const { mutate: addTravelPeriod } = useAddTravelPeriod();
  const { mutate: requestPlanChange } = useRequestPlanChange();
  const { mutate: markNotificationRead } = useMarkPortalNotificationRead();
  const { mutate: sendAccessCredentials } = useSendAccessCredentials();
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  
  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    setToasts(prev => [...prev, { message, type, id: generateUUID() }]);
  };
  const closeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };
  
  if (isLoading) {
    return (
      <div className="bg-black text-white min-h-screen">
        <header className="p-6 border-b border-gray-800"><Logo /></header>
        <main className="p-6"><DashboardSkeleton /></main>
      </div>
    );
  }

  if (error) {
    return (
        <div className="bg-black text-red-400 min-h-screen flex flex-col items-center justify-center text-center p-6">
            <Logo />
            <p className="mt-8 text-lg">{error.message || 'Acesso negado ou link inválido.'}</p>
            <button 
                onClick={() => window.location.hash = ''} 
                className="mt-8 flex items-center gap-2 bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors"
                aria-label="Voltar"
            >
                <ChevronLeftIcon className="w-5 h-5"/>
                Voltar
            </button>
        </div>
    );
  }

  if (!data || !data.client) {
      return (
        <div className="bg-black text-white min-h-screen">
            <header className="p-6 border-b border-gray-800"><Logo /></header>
            <main className="p-6"><DashboardSkeleton /></main>
        </div>
      );
  }
  
  const { client, user, plan, allPlans, planCategories, appointments, travelPeriods, notifications } = data;

  const editingEnabled = client.portal_editing_enabled;
  const unreadNotificationsCount = notifications ? notifications.filter(n => !n.is_read).length : 0;

  const handleMarkRead = (id: string) => {
      markNotificationRead({ notificationId: id, clientId: client.id, accessKey });
  };

  const renderView = () => {
    switch(activeView) {
      case 'dashboard': return <DashboardView client={client} plan={plan} appointments={appointments} travelPeriods={travelPeriods} onSelectAppointment={setSelectedAppointment} />;
      case 'profile': return <ProfileView client={client} isEditing={isEditing} setIsEditing={setIsEditing} editingEnabled={editingEnabled} updateClient={updateClient} showToast={showToast} />;
      case 'appointments': return <AppointmentsView appointments={appointments} onSelectAppointment={setSelectedAppointment} />;
      case 'plans': return <PlansView currentPlan={plan} allPlans={allPlans} planCategories={planCategories} client={client} requestPlanChange={requestPlanChange} showToast={showToast} />;
      case 'travel': return <TravelView travelPeriods={travelPeriods} addTravelPeriod={addTravelPeriod} clientId={client.id} showToast={showToast} />;
      case 'notifications': return <NotificationsView notifications={notifications || []} onMarkRead={handleMarkRead} />;
      case 'access': return <AccessView client={client} updateClient={updateClient} sendCredentials={sendAccessCredentials} showToast={showToast} />;
      default: return <DashboardView client={client} plan={plan} appointments={appointments} travelPeriods={travelPeriods} onSelectAppointment={setSelectedAppointment}/>;
    }
  };

  const NavItem: React.FC<{ view: string; icon: React.ReactNode; label: string; badge?: number }> = ({ view, icon, label, badge }) => (
      <button onClick={() => setActiveView(view)} className={`flex items-center justify-between w-full p-3 rounded-lg text-left transition-colors text-base ${activeView === view ? 'bg-red-500 text-black font-semibold' : 'hover:bg-gray-700 text-gray-200'}`}>
          <div className="flex items-center gap-3">
             {icon}
             {label}
          </div>
          {badge !== undefined && badge > 0 && (
              <span className="bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">{badge}</span>
          )}
      </button>
  );

  return (
    <div className="bg-black text-white min-h-screen font-sans">
      <header className="p-4 md:p-6 border-b border-gray-800 flex justify-between items-center">
        <div className="flex items-center gap-4">
            <button 
                onClick={() => window.location.hash = ''}
                className="flex items-center gap-2 p-2 rounded-lg text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                aria-label="Voltar"
            >
                <ChevronLeftIcon className="w-6 h-6"/>
                <span className="hidden sm:inline font-semibold">Voltar</span>
            </button>
            <Logo />
        </div>
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center font-bold text-black text-lg">
                {client.name.charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block">
                <p className="font-semibold text-white truncate">{client.name}</p>
                <p className="text-xs text-gray-400">Portal do Cliente</p>
            </div>
        </div>
      </header>

      {user?.portal_welcome_message && (
          <div className="bg-gray-800/50 p-4 m-4 md:m-6 rounded-xl border border-gray-700">
              <p className="text-gray-300 text-center text-sm">{user.portal_welcome_message}</p>
          </div>
      )}

      <main className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="lg:col-span-1 bg-gray-800 border border-gray-700 rounded-xl p-4 self-start">
            <nav className="space-y-2">
                <NavItem view="dashboard" icon={<UserIcon className="w-5 h-5"/>} label="Visão Geral" />
                <NavItem view="notifications" icon={<BellIcon className="w-5 h-5"/>} label="Notificações" badge={unreadNotificationsCount} />
                <NavItem view="profile" icon={<InfoIcon className="w-5 h-5"/>} label="Meus Dados" />
                <NavItem view="appointments" icon={<CalendarIcon className="w-5 h-5"/>} label="Agendamentos" />
                <NavItem view="plans" icon={<ClipboardList className="w-5 h-5"/>} label="Planos e Fatura" />
                <NavItem view="travel" icon={<PlaneIcon className="w-5 h-5"/>} label="Ausências" />
                <NavItem view="access" icon={<LockIcon className="w-5 h-5"/>} label="Acesso" />
            </nav>
        </aside>
        <div className="lg:col-span-3 bg-gray-800 border border-gray-700 rounded-xl p-4 md:p-6">
          {renderView()}
        </div>
      </main>

      <footer className="text-center p-6 text-xs text-gray-600 border-t border-gray-800 mt-6">
          Aura Pet &copy; {new Date().getFullYear()}
      </footer>

      {toasts.map(toast => (
          <Toast key={toast.id} id={toast.id} message={toast.message} type={toast.type} onClose={() => closeToast(toast.id)} />
      ))}
      {selectedAppointment && <RouteMapModal appointment={selectedAppointment} onClose={() => setSelectedAppointment(null)} />}
    </div>
  );
};

const DashboardView = ({ client, plan, appointments, travelPeriods, onSelectAppointment } : { client: Client, plan: Plan | null, appointments: Appointment[], travelPeriods: TravelPeriod[], onSelectAppointment: (app: Appointment) => void }) => {
    const upcomingAppointments = useMemo(() => appointments.filter(a => a.status === AppointmentStatus.PENDING && new Date(a.date) >= new Date()).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()).slice(0, 3), [appointments]);
    const recentCompleted = useMemo(() => appointments.filter(a => a.status === AppointmentStatus.COMPLETED).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 3), [appointments]);
    const nextTravel = useMemo(() => travelPeriods.filter(t => new Date(t.start_date) >= new Date()).sort((a,b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())[0], [travelPeriods]);
    
    const usageStats = useMemo(() => {
        if (!plan) return null;
        
        const today = new Date();
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);

        const completedCount = appointments.filter(app => 
            app.status === AppointmentStatus.COMPLETED && 
            new Date(app.date) >= startOfMonth && 
            new Date(app.date) <= endOfMonth
        ).length;

        const multiplier = plan.frequency === PlanFrequency.WEEKLY ? 4 : 1;
        const monthlyLimit = plan.sessions_per_frequency * multiplier;
        const monthlyBasePrice = plan.price * multiplier;

        const extraSessions = Math.max(0, completedCount - monthlyLimit);
        
        let unitPrice = plan.price_per_session;
        if (!unitPrice || unitPrice <= 0) {
             unitPrice = plan.price / plan.sessions_per_frequency;
        }
        
        const extraCost = extraSessions * unitPrice;
        const totalCost = monthlyBasePrice + extraCost;
        const progressPercentage = Math.min(100, (completedCount / monthlyLimit) * 100);

        return {
            completedCount,
            monthlyLimit,
            monthlyBasePrice,
            extraSessions,
            extraCost,
            totalCost,
            progressPercentage
        };
    }, [plan, appointments]);

    return (
        <div className="space-y-6 animate-fade-in">
            <h2 className="text-2xl font-bold text-white">Olá, {client.name.split(' ')[0]}!</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-900/50 p-6 rounded-xl border border-gray-800">
                    <h3 className="font-semibold text-red-500 mb-4 flex items-center gap-2"><WalletIcon/> Minha Assinatura & Consumo</h3>
                    {plan && usageStats ? (
                        <>
                            <div className="flex justify-between items-end mb-2">
                                <div>
                                    <p className="text-lg font-bold text-white">{plan.name}</p>
                                    <p className="text-xs text-gray-400">Renovação Mensal</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-2xl font-bold text-white">R$ {usageStats.totalCost.toFixed(2)}</p>
                                    <p className="text-xs text-gray-400">Fatura Estimada</p>
                                </div>
                            </div>
                            
                            {usageStats.extraSessions > 0 && (
                                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-2 mb-3 flex justify-between items-center text-sm">
                                    <span className="text-yellow-200">Excedente ({usageStats.extraSessions}x)</span>
                                    <span className="font-bold text-yellow-200">+ R$ {usageStats.extraCost.toFixed(2)}</span>
                                </div>
                            )}

                            <div className="mt-4">
                                <div className="flex justify-between text-xs text-gray-400 mb-1">
                                    <span>Consumo do Mês</span>
                                    <span>{usageStats.completedCount} / {usageStats.monthlyLimit} sessões</span>
                                </div>
                                <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
                                    <div 
                                        className={`h-2.5 rounded-full ${usageStats.extraSessions > 0 ? 'bg-yellow-500' : 'bg-red-500'}`} 
                                        style={{ width: `${usageStats.progressPercentage}%` }}
                                    ></div>
                                </div>
                                {usageStats.extraSessions > 0 && <p className="text-xs text-yellow-500 mt-1 text-right">+ {usageStats.extraSessions} sessões extras</p>}
                            </div>
                        </>
                    ) : (
                        <p className="text-gray-400">Você não tem um plano ativo no momento.</p>
                    )}
                </div>
                {nextTravel && (
                    <div className="bg-gray-900/50 p-6 rounded-xl border border-gray-800">
                        <h3 className="font-semibold text-blue-400 mb-3 flex items-center gap-2"><PlaneIcon/> Próxima Ausência</h3>
                        <p className="text-lg font-bold text-white">
                            {new Date(nextTravel.start_date).toLocaleDateString()} a {new Date(nextTravel.end_date).toLocaleDateString()}
                        </p>
                        <p className="text-sm text-gray-400 mt-1">Status dos agendamentos neste período será "Viajando".</p>
                    </div>
                )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <h3 className="font-semibold text-white mb-3">Próximos Agendamentos</h3>
                    <div className="space-y-3">
                        {upcomingAppointments.length > 0 ? upcomingAppointments.map(app => (
                            <div key={app.id} className="bg-gray-900/50 p-3 rounded-lg flex justify-between items-center">
                                <div>
                                    <p className="font-medium text-white">{app.title}</p>
                                    <p className="text-sm text-gray-400">{new Date(app.date).toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'})}</p>
                                </div>
                                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(app.status)}`}>{app.status}</span>
                            </div>
                        )) : <p className="text-sm text-gray-500 bg-gray-900/50 p-4 rounded-lg text-center">Nenhum agendamento futuro.</p>}
                    </div>
                </div>
                <div>
                    <h3 className="font-semibold text-white mb-3">Últimos Atendimentos Concluídos</h3>
                    <div className="space-y-3">
                        {recentCompleted.length > 0 ? recentCompleted.map(app => (
                             <div key={app.id} className="bg-gray-900/50 p-3 rounded-lg">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <p className="font-medium text-white">{app.title}</p>
                                        <p className="text-sm text-gray-400">{new Date(app.date).toLocaleDateString()}</p>
                                    </div>
                                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(app.status)}`}>{app.status}</span>
                                </div>
                                {app.gps_track && (
                                    <button onClick={() => onSelectAppointment(app)} className="w-full mt-3 text-sm flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors">
                                        <RouteIcon className="w-4 h-4" /> Ver Rota do Passeio
                                    </button>
                                )}
                            </div>
                        )) : <p className="text-sm text-gray-500 bg-gray-900/50 p-4 rounded-lg text-center">Nenhum atendimento concluído.</p>}
                    </div>
                </div>
            </div>
        </div>
    );
};

const NotificationsView = ({ notifications, onMarkRead }: { notifications: Notification[], onMarkRead: (id: string) => void }) => {
    return (
        <div className="space-y-6 animate-fade-in">
            <h2 className="text-2xl font-bold text-white">Notificações</h2>
            <div className="space-y-3">
                {notifications.length > 0 ? notifications.map(notification => (
                    <div 
                        key={notification.id} 
                        className={`p-4 rounded-xl border transition-colors ${notification.is_read ? 'bg-gray-900/30 border-gray-800' : 'bg-gray-800 border-red-500/30'}`}
                        onClick={() => !notification.is_read && onMarkRead(notification.id)}
                    >
                        <div className="flex justify-between items-start mb-2">
                            <h4 className={`font-semibold ${notification.is_read ? 'text-gray-300' : 'text-white'}`}>{notification.title}</h4>
                            {!notification.is_read && <span className="w-2 h-2 bg-red-500 rounded-full"></span>}
                        </div>
                        <p className="text-sm text-gray-400">{notification.message}</p>
                        <p className="text-xs text-gray-500 mt-2 text-right">{new Date(notification.created_at).toLocaleString('pt-BR')}</p>
                    </div>
                )) : (
                    <div className="text-center py-12 bg-gray-900/50 rounded-xl border border-gray-800">
                        <BellIcon className="w-12 h-12 mx-auto mb-4 text-gray-600" />
                        <p className="text-gray-400">Nenhuma notificação no momento.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const ProfileView = ({ client, isEditing, setIsEditing, editingEnabled, updateClient, showToast }: { client: Client, isEditing: boolean, setIsEditing: (isEditing: boolean) => void, editingEnabled: boolean, updateClient: any, showToast: (msg: string, type: 'success' | 'error' | 'info') => void }) => {
  const [formData, setFormData] = useState(client);
  useEffect(() => setFormData(client), [client]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  const handlePetChange = (index: number, e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const newPets = [...formData.pets];
    (newPets[index] as any)[name] = (name === 'age' || name === 'weight') ? parseFloat(value) : value;
    setFormData(prev => ({ ...prev, pets: newPets }));
  };
  const handlePetBirthdateUnknownChange = (index: number, checked: boolean) => {
    const newPets = [...formData.pets];
    newPets[index] = {
        ...newPets[index],
        birthdate_unknown: checked,
        birthdate: checked ? undefined : newPets[index].birthdate
    };
    setFormData(prev => ({ ...prev, pets: newPets }));
  };
  const handleAddPet = () => setFormData(prev => ({...prev, pets: [...prev.pets, {id: `new-${generateUUID()}`, name: '', breed: '', size: 'Pequeno', weight: 0, behavior: '', age: 0, notes: '', nickname: '', birthdate_unknown: false}]}));
  const handleRemovePet = (id: string) => setFormData(prev => ({...prev, pets: prev.pets.filter(p => p.id !== id)}));
  
  const handleSave = () => {
    updateClient(formData, {
        onSuccess: () => {
            setIsEditing(false);
            showToast('Dados atualizados com sucesso!', 'success');
        },
        onError: () => showToast('Falha ao atualizar dados.', 'error')
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Meus Dados</h2>
        {editingEnabled && !isEditing && <button onClick={() => setIsEditing(true)} className="flex items-center gap-2 bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-500"><EditIcon className="w-4 h-4"/> Editar</button>}
      </div>
      
      <div className="space-y-4">
          <h3 className="font-semibold text-red-500 border-b border-gray-700 pb-2">Informações de Contato</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InfoItem label="Nome Completo" value={formData.name} name="name" isEditing={isEditing} onChange={handleChange} />
              <InfoItem label="Telefone" value={formData.phone} name="phone" isEditing={isEditing} onChange={handleChange} />
              <InfoItem label="Email" value={formData.email} name="email" isEditing={isEditing} onChange={handleChange} />
          </div>
          <h3 className="font-semibold text-red-500 border-b border-gray-700 pb-2 mt-6">Endereço</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InfoItem label="Rua" value={formData.address_street || ''} name="address_street" isEditing={isEditing} onChange={handleChange} />
              <InfoItem label="Número" value={formData.address_number || ''} name="address_number" isEditing={isEditing} onChange={handleChange} />
              <InfoItem label="Complemento" value={formData.address_complement || ''} name="address_complement" isEditing={isEditing} onChange={handleChange} />
              <InfoItem label="Bairro" value={formData.address_neighborhood || ''} name="address_neighborhood" isEditing={isEditing} onChange={handleChange} />
              <InfoItem label="Cidade" value={formData.address_city || ''} name="address_city" isEditing={isEditing} onChange={handleChange} />
              <InfoItem label="CEP" value={formData.address_zip_code || ''} name="address_zip_code" isEditing={isEditing} onChange={handleChange} />
          </div>
          <h3 className="font-semibold text-red-500 border-b border-gray-700 pb-2 mt-6">Meus Pets</h3>
          <div className="space-y-4">
              {formData.pets.map((pet, index) => (
                  <div key={pet.id} className="bg-gray-900/50 p-4 rounded-lg relative">
                      {isEditing && <button onClick={() => handleRemovePet(pet.id)} className="absolute top-2 right-2 p-1 text-red-400 hover:text-red-300"><DeleteIcon className="w-5 h-5"/></button>}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <InfoItem label="Nome do Pet" value={pet.name} name="name" isEditing={isEditing} onChange={e => handlePetChange(index, e)} />
                         <InfoItem label="Raça" value={pet.breed} name="breed" isEditing={isEditing} onChange={e => handlePetChange(index, e)} />
                         <div className="md:col-span-2 grid grid-cols-3 gap-4">
                            <InfoItem label="Idade" value={String(pet.age)} name="age" type="number" isEditing={isEditing} onChange={e => handlePetChange(index, e)} />
                            <InfoItem label="Peso (kg)" value={String(pet.weight)} name="weight" type="number" isEditing={isEditing} onChange={e => handlePetChange(index, e)} />
                             <div>
                                 <label className="text-sm text-gray-400">Porte</label>
                                 {isEditing ? (
                                     <select name="size" value={pet.size} onChange={e => handlePetChange(index, e)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 mt-1">
                                         <option>Pequeno</option><option>Médio</option><option>Grande</option>
                                     </select>
                                 ) : <p className="text-white font-medium mt-1">{pet.size}</p>}
                             </div>
                         </div>
                         <div className="md:col-span-2">
                            <label className="text-sm text-gray-400">Aniversário</label>
                            <div className="flex items-center gap-3 mt-1">
                                {isEditing ? (
                                    <>
                                        <input 
                                            type="date" 
                                            name="birthdate" 
                                            value={pet.birthdate ? toLocalISOString(new Date(pet.birthdate)) : ''} 
                                            onChange={e => handlePetChange(index, e)} 
                                            disabled={pet.birthdate_unknown}
                                            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                        />
                                        <label className="flex items-center gap-2 cursor-pointer whitespace-nowrap">
                                            <input 
                                                type="checkbox" 
                                                checked={pet.birthdate_unknown || false} 
                                                onChange={e => handlePetBirthdateUnknownChange(index, e.target.checked)}
                                                className="w-4 h-4 text-red-600 bg-gray-900 border-gray-500 rounded focus:ring-red-500"
                                            />
                                            <span className="text-sm text-gray-300">Não sei</span>
                                        </label>
                                    </>
                                ) : (
                                    <p className="text-white font-medium">
                                        {pet.birthdate_unknown ? 'Não sei' : (pet.birthdate ? new Date(pet.birthdate).toLocaleDateString('pt-BR') : 'Não informado')}
                                    </p>
                                )}
                            </div>
                         </div>
                         <div className="md:col-span-2">
                            <InfoItem label="Comportamento/Notas" value={pet.behavior} name="behavior" isEditing={isEditing} onChange={e => handlePetChange(index, e)} />
                         </div>
                      </div>
                  </div>
              ))}
              {isEditing && <button onClick={handleAddPet} className="w-full flex items-center justify-center gap-2 mt-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg"><PlusIcon className="w-5 h-5"/> Adicionar Pet</button>}
          </div>
      </div>
      {isEditing && (
          <div className="flex justify-end gap-4 mt-6 pt-4 border-t border-gray-700">
              <button onClick={() => { setIsEditing(false); setFormData(client); }} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500">Cancelar</button>
              <button onClick={handleSave} className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400">Salvar Alterações</button>
          </div>
      )}
    </div>
  );
};
const InfoItem = ({label, value, isEditing, onChange, name, type='text'}: {label:string, value:string, isEditing:boolean, onChange: any, name:string, type?: string}) => (
    <div>
        <label className="text-sm text-gray-400">{label}</label>
        {isEditing ? <input type={type} name={name} value={value} onChange={onChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 mt-1"/> : <p className="text-white font-medium mt-1">{value || 'Não informado'}</p>}
    </div>
);

const AppointmentsView = ({ appointments, onSelectAppointment }: { appointments: Appointment[], onSelectAppointment: (app: Appointment) => void }) => {
  const sortedAppointments = useMemo(() => [...appointments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [appointments]);
  return (
    <div className="space-y-6 animate-fade-in">
        <h2 className="text-2xl font-bold text-white">Histórico de Agendamentos</h2>
        <div className="space-y-4">
            {sortedAppointments.length > 0 ? sortedAppointments.map(app => (
                <div key={app.id} className="bg-gray-900/50 p-4 rounded-lg">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                        <div>
                            <p className="font-semibold text-white text-lg">{app.title}</p>
                            <p className="text-sm text-gray-400">{new Date(app.date).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })}</p>
                        </div>
                        <span className={`mt-2 sm:mt-0 px-3 py-1 text-xs font-semibold rounded-full ${getStatusBadge(app.status)}`}>{app.status}</span>
                    </div>
                    {app.observation && <p className="text-gray-300 mt-3 border-l-2 border-red-500 pl-3 text-sm">{app.observation}</p>}
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm text-center">
                         {app.gps_distance && <div className="bg-gray-800 p-2 rounded-md"><span className="text-gray-400 flex items-center justify-center gap-1"><MapPinIcon className="w-4 h-4"/> Distância</span> <span className="font-semibold text-white">{app.gps_distance.toFixed(2)} km</span></div>}
                         {app.gps_duration && <div className="bg-gray-800 p-2 rounded-md"><span className="text-gray-400 flex items-center justify-center gap-1"><TimerIcon className="w-4 h-4"/> Duração</span> <span className="font-semibold text-white">{formatDuration(app.gps_duration)}</span></div>}
                         {app.gps_track && <button onClick={() => onSelectAppointment(app)} className="sm:col-span-1 col-span-2 bg-gray-700 hover:bg-gray-600 p-2 rounded-md font-semibold flex items-center justify-center gap-2"><RouteIcon className="w-4 h-4"/> Ver Rota</button>}
                    </div>
                </div>
            )) : <p className="text-center text-gray-500 py-8">Nenhum agendamento encontrado.</p>}
        </div>
    </div>
  )
};

const PlansView = ({ currentPlan, allPlans, planCategories, client, requestPlanChange, showToast }: { currentPlan: Plan | null, allPlans: Plan[], planCategories: PlanCategory[], client: Client, requestPlanChange: any, showToast: any }) => {
    const [selectedPlanId, setSelectedPlanId] = useState('');
    const [reason, setReason] = useState('');
    const [isRequesting, setIsRequesting] = useState(false);
    const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);

    const availablePlans = useMemo(() => allPlans.filter(p => p.id !== currentPlan?.id && p.visible_in_portal !== false), [allPlans, currentPlan]);

    const plansByCategory = useMemo(() => {
        const grouped: { [key: string]: Plan[] } = { 'geral': [] };
        
        planCategories.forEach(cat => {
            grouped[cat.id] = [];
        });

        availablePlans.forEach(plan => {
            if (plan.category_id && grouped[plan.category_id]) {
                grouped[plan.category_id].push(plan);
            } else {
                grouped['geral'].push(plan);
            }
        });
        return grouped;
    }, [availablePlans, planCategories]);

    const categoryOrder = useMemo(() => {
        const orderedCategoryIds = planCategories.sort((a, b) => a.name.localeCompare(b.name)).map(c => c.id);
        const allCategoryIds = new Set(orderedCategoryIds);
        
        if (plansByCategory['geral']?.length > 0) {
            allCategoryIds.add('geral');
        }
        
        availablePlans.forEach(p => {
            if(p.category_id && !allCategoryIds.has(p.category_id)) {
                allCategoryIds.add(p.category_id);
            }
        });

        const finalOrder = [...orderedCategoryIds];
        if (allCategoryIds.has('geral')) {
            finalOrder.push('geral');
        }
        
        return finalOrder.filter(id => plansByCategory[id]?.length > 0);

    }, [planCategories, availablePlans, plansByCategory]);

    const handleRequest = () => {
        if (!selectedPlanId) {
            showToast('Por favor, selecione um novo plano.', 'info'); return;
        }
        const selectedPlan = allPlans.find(p => p.id === selectedPlanId);
        if (!selectedPlan) return;

        const requestDetails: PlanChangeRequest = { requested_plan_id: selectedPlanId, requested_plan_name: selectedPlan.name, reason };
        requestPlanChange({ clientId: client.id, requestDetails }, {
            onSuccess: () => {
                showToast('Sua solicitação foi enviada!', 'success');
                setIsRequesting(false);
                setSelectedPlanId('');
                setReason('');
                setExpandedPlanId(null);
            },
            onError: () => showToast('Falha ao enviar solicitação.', 'error')
        });
    };

    const togglePlanExpansion = (planId: string) => {
        setExpandedPlanId(prev => prev === planId ? null : planId);
        if (selectedPlanId !== planId) {
            setSelectedPlanId(planId);
            setIsRequesting(false); 
        }
    };

    return (
        <div className="space-y-8 animate-fade-in">
             <div>
                <h2 className="text-2xl font-bold text-white mb-4">Meu Plano Atual</h2>
                {currentPlan ? (
                    <div className="bg-gray-900/50 p-6 rounded-xl border-l-4 border-red-500">
                        <p className="text-2xl font-bold text-white">{currentPlan.name}</p>
                        <p className="text-3xl text-gray-200 mt-2">R$ {currentPlan.price.toFixed(2)} <span className="text-lg text-gray-500">/ {currentPlan.frequency}</span></p>
                        <p className="text-md text-gray-400 mt-2">{currentPlan.sessions_per_frequency} sessões por período</p>
                        {currentPlan.notes && <p className="text-sm text-gray-500 mt-3">{currentPlan.notes}</p>}
                    </div>
                ) : (
                     <div className="bg-gray-900/50 p-6 rounded-xl text-center">
                        <p className="text-gray-400">Você não tem um plano de assinatura ativo.</p>
                     </div>
                )}
             </div>
             <div>
                <h2 className="text-2xl font-bold text-white mb-4">Outros Planos Disponíveis</h2>
                {client.requested_plan_change ? (
                     <div className="bg-blue-900/50 p-6 rounded-xl border border-blue-500/30 text-center">
                         <p className="font-semibold text-blue-300">Você já tem uma solicitação de alteração para o plano "{client.requested_plan_change.requested_plan_name}" em andamento.</p>
                         <p className="text-sm text-blue-400 mt-2">Aguarde o contato do profissional para finalizar a mudança.</p>
                     </div>
                ): (
                    <div className="space-y-4">
                        {availablePlans.length > 0 ? categoryOrder.map(categoryId => {
                            const categoryPlans = plansByCategory[categoryId];
                            const category = planCategories.find(c => c.id === categoryId);
                            const categoryName = category ? category.name : 'Geral';

                            return (
                                <CategoryFolder key={categoryId} categoryName={categoryName} planCount={categoryPlans.length}>
                                    {categoryPlans.map(plan => {
                                        const isExpanded = expandedPlanId === plan.id;
                                        const isSelected = selectedPlanId === plan.id;
                                        
                                        return (
                                            <div 
                                                key={plan.id} 
                                                className={`rounded-lg border-2 transition-all cursor-pointer overflow-hidden ${isSelected ? 'border-red-500 bg-red-900/10' : 'border-gray-700 bg-gray-900/50 hover:border-gray-600'}`} 
                                                onClick={() => togglePlanExpansion(plan.id)}
                                            >
                                                <div className="p-4 flex justify-between items-center">
                                                    <div>
                                                        <p className="font-semibold text-white">{plan.name}</p>
                                                        <p className="text-lg font-bold text-gray-300">R$ {plan.price.toFixed(2)} <span className="text-sm text-gray-500">/ {plan.frequency}</span></p>
                                                    </div>
                                                    <ChevronDownIcon className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                                                </div>
                                                
                                                {isExpanded && (
                                                    <div className="px-4 pb-4 pt-0 border-t border-gray-700/50 animate-fade-in">
                                                        <div className="mt-3 grid grid-cols-2 gap-4 text-sm text-gray-300 mb-4">
                                                            <div>
                                                                <span className="block text-gray-500 text-xs uppercase">Sessões</span>
                                                                <span className="font-medium">{plan.sessions_per_frequency}x por {plan.frequency === PlanFrequency.WEEKLY ? 'semana' : 'mês'}</span>
                                                            </div>
                                                            {plan.session_duration && (
                                                                <div>
                                                                    <span className="block text-gray-500 text-xs uppercase">Duração</span>
                                                                    <span className="font-medium">{plan.session_duration} min/sessão</span>
                                                                </div>
                                                            )}
                                                            {plan.price_per_session && (
                                                                <div>
                                                                    <span className="block text-gray-500 text-xs uppercase">Preço Unitário</span>
                                                                    <span className="font-medium">R$ {plan.price_per_session.toFixed(2)}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        {plan.notes && (
                                                            <div className="mb-4">
                                                                <span className="block text-gray-500 text-xs uppercase mb-1">Detalhes</span>
                                                                <p className="text-sm text-gray-400 italic">{plan.notes}</p>
                                                            </div>
                                                        )}
                                                        
                                                        {!isRequesting ? (
                                                            <button 
                                                                onClick={(e) => { e.stopPropagation(); setSelectedPlanId(plan.id); setIsRequesting(true); }}
                                                                className="w-full bg-red-500 text-black font-bold py-2 rounded-lg hover:bg-red-400 transition-colors"
                                                            >
                                                                Solicitar Troca para este Plano
                                                            </button>
                                                        ) : isSelected && (
                                                            <div className="space-y-3 bg-gray-800 p-3 rounded-lg border border-gray-600" onClick={e => e.stopPropagation()}>
                                                                <textarea 
                                                                    value={reason} 
                                                                    onChange={e => setReason(e.target.value)} 
                                                                    placeholder="Motivo da troca (opcional)" 
                                                                    rows={2} 
                                                                    className="w-full bg-gray-700 border border-gray-500 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-red-500 focus:border-red-500"
                                                                ></textarea>
                                                                <div className="flex justify-end gap-3">
                                                                    <button 
                                                                        onClick={() => setIsRequesting(false)} 
                                                                        className="text-gray-300 text-sm font-semibold hover:text-white"
                                                                    >
                                                                        Cancelar
                                                                    </button>
                                                                    <button 
                                                                        onClick={handleRequest} 
                                                                        className="bg-red-500 text-black text-sm font-bold py-1.5 px-4 rounded-lg hover:bg-red-400"
                                                                    >
                                                                        Confirmar
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </CategoryFolder>
                            )
                        }) : (
                            <div className="text-center py-8 bg-gray-900/50 rounded-lg">
                                <p className="text-gray-400">Nenhum outro plano disponível no momento.</p>
                            </div>
                        )}
                    </div>
                )}
             </div>
        </div>
    );
};

const TravelView = ({ travelPeriods, addTravelPeriod, clientId, showToast }: { travelPeriods: TravelPeriod[], addTravelPeriod: any, clientId: string, showToast: any }) => {
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [notes, setNotes] = useState('');
    
    const sortedPeriods = useMemo(() => [...travelPeriods].sort((a,b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime()), [travelPeriods]);

    const handleAdd = () => {
        if (!startDate || !endDate) {
            showToast('Por favor, preencha as datas de início e fim.', 'info'); return;
        }
        const start = parseLocalDate(startDate);
        const end = parseLocalDate(endDate);

        if (start > end) {
            showToast('A data de início não pode ser depois da data de fim.', 'info'); return;
        }
        
        addTravelPeriod({ clientId, startDate: start, endDate: end, notes }, {
            onSuccess: () => {
                setStartDate(''); setEndDate(''); setNotes('');
                showToast('Período de ausência adicionado!', 'success');
            }
        });
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <h2 className="text-2xl font-bold text-white">Minhas Ausências</h2>
            <div className="bg-gray-900/50 p-4 rounded-lg space-y-4">
                <h3 className="font-semibold text-white">Adicionar Novo Período</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/>
                     <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/>
                 </div>
                 <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Observação (opcional)" rows={2} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"></textarea>
                 <div className="text-right">
                    <button onClick={handleAdd} className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg">Adicionar</button>
                 </div>
            </div>
             <div>
                <h3 className="font-semibold text-white mb-3">Histórico de Ausências</h3>
                <div className="space-y-3">
                    {sortedPeriods.length > 0 ? sortedPeriods.map(period => (
                        <div key={period.id} className="bg-gray-900/50 p-3 rounded-lg">
                            <p className="font-medium text-white">{new Date(period.start_date).toLocaleDateString()} a {new Date(period.end_date).toLocaleDateString()}</p>
                            {period.notes && <p className="text-sm text-gray-400 mt-1">{period.notes}</p>}
                        </div>
                    )) : <p className="text-sm text-gray-500 text-center py-4">Nenhum período de ausência registrado.</p>}
                </div>
             </div>
        </div>
    );
};

const AccessView = ({ client, updateClient, sendCredentials, showToast }: { client: Client, updateClient: any, sendCredentials: any, showToast: any }) => {
    const [username, setUsername] = useState(client.portal_username || '');
    const [password, setPassword] = useState(client.portal_password || '');
    const [showPassword, setShowPassword] = useState(false);
    
    const hasCredentials = !!client.portal_username && !!client.portal_password;

    const generateCredentials = () => {
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const generatedUser = `${client.name.split(' ')[0].toLowerCase()}${randomNum}`;
        const generatedPass = Math.random().toString(36).slice(-8);
        
        setUsername(generatedUser);
        setPassword(generatedPass);
    };

    const handleSave = () => {
        updateClient({ ...client, portal_username: username, portal_password: password }, {
            onSuccess: () => showToast('Credenciais de acesso atualizadas!', 'success'),
            onError: () => showToast('Erro ao salvar credenciais.', 'error')
        });
    };

    const handleSendEmail = () => {
        sendCredentials({ email: client.email, username, password }, {
            onSuccess: () => showToast('E-mail com credenciais enviado!', 'success'),
            onError: () => showToast('Erro ao enviar e-mail.', 'error')
        });
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <h2 className="text-2xl font-bold text-white">Credenciais de Acesso</h2>
            <p className="text-gray-400 text-sm">
                Configure aqui um usuário e senha para acesso direto ao seu portal.
            </p>

            <div className="bg-gray-900/50 p-6 rounded-xl border border-gray-800 max-w-md mx-auto md:mx-0">
                {(!hasCredentials && !username) ? (
                    <div className="text-center py-6 space-y-4">
                        <LockIcon className="w-16 h-16 text-gray-600 mx-auto" />
                        <p className="text-gray-300">Você ainda não possui credenciais de acesso configuradas.</p>
                        <button 
                            onClick={generateCredentials}
                            className="bg-red-500 text-black font-bold py-3 px-6 rounded-lg hover:bg-red-400 transition-colors w-full"
                        >
                            Gerar Credenciais de Acesso
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Usuário</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                    <UserIcon className="w-5 h-5"/>
                                </div>
                                <input 
                                    type="text" 
                                    value={username} 
                                    onChange={(e) => setUsername(e.target.value)} 
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-2.5 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Senha</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                    <LockIcon className="w-5 h-5"/>
                                </div>
                                <input 
                                    type={showPassword ? "text" : "password"} 
                                    value={password} 
                                    onChange={(e) => setPassword(e.target.value)} 
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-10 py-2.5 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"
                                />
                                <button 
                                    type="button" 
                                    onClick={() => setShowPassword(!showPassword)} 
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white"
                                >
                                    {showPassword ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        <div className="pt-4 flex flex-col gap-3">
                            <button 
                                onClick={handleSave}
                                className="bg-red-500 text-black font-bold py-2 px-4 rounded-lg hover:bg-red-400 transition-colors w-full"
                            >
                                Salvar Alterações
                            </button>
                            <button 
                                onClick={generateCredentials}
                                className="bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors w-full text-sm"
                            >
                                Gerar Novas Credenciais Aleatórias
                            </button>
                            {hasCredentials && (
                                <button 
                                    onClick={handleSendEmail}
                                    className="flex items-center justify-center gap-2 text-red-400 hover:text-red-300 font-medium py-2 px-4 rounded-lg transition-colors w-full text-sm mt-2 border border-red-500/30 hover:bg-red-500/10"
                                >
                                    <MailIcon className="w-4 h-4" />
                                    Enviar dados por E-mail
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomerPortal;