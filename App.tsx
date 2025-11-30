import React, { useState, useMemo, useEffect, useRef, forwardRef } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { useAuthStore, useUiStore, useNotifications, useMarkNotificationRead } from './hooks';
import { DashboardIcon, ClientsIcon, CalendarIcon, AdminIcon, ClipboardCheckIcon, CheckIcon, InfoIcon, CloseIcon, LogOutIcon, PlanIcon, BellIcon, MoreVerticalIcon, ChevronLeftIcon, PlaneIcon, UserIcon, ClipboardList } from './components/icons';
import Dashboard from './components/Dashboard';
import ClientManager from './components/ClientManager';
import AppointmentCalendar from './components/AppointmentCalendar/index';
import SettingsPage from './components/SettingsPage';
import { Logo } from './components/Logo';
import AuthPage from './components/AuthPage';
import CheckinPage from './components/CheckinPage';
import PlansPage from './components/PlansPage';
import { api } from './services/api';
import LandingPage from './components/LandingPage';
import CustomerPortal from './components/CustomerPortal';
import { User, UserRole, Notification, NotificationType, StaffPermissions } from './types';

// Toast Component
interface ToastProps { message: string; type: 'success' | 'info' | 'reminder' | 'error'; onClose: () => void; }
const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => onClose(), 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const theme = {
    success: { icon: <CheckIcon className="w-6 h-6 text-green-400" />, style: 'border-green-500/50' },
    info: { icon: <InfoIcon className="w-6 h-6 text-blue-400" />, style: 'border-blue-500/50' },
    reminder: { icon: <BellIcon className="w-6 h-6 text-yellow-400" />, style: 'border-yellow-500/50' },
    error: { icon: <InfoIcon className="w-6 h-6 text-red-400" />, style: 'border-red-500/50' },
  };

  return (
    <div className="fixed bottom-8 right-8 z-[100] animate-slide-in-up">
      <div className={`flex items-start bg-gray-800 text-white py-3 px-5 rounded-lg shadow-2xl border ${theme[type].style} max-w-sm`}>
        <div className="shrink-0 mr-3 pt-0.5">{theme[type].icon}</div>
        <p className="font-medium text-sm text-gray-200 break-words">{message}</p>
        <button onClick={onClose} className="ml-4 -mr-2 p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors shrink-0">
          <CloseIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

const NavItem: React.FC<{ icon: React.ReactNode; label: string; isActive: boolean; onClick: () => void; }> = ({ icon, label, isActive, onClick }) => (
    <a
      href="#"
      onClick={(e) => { e.preventDefault(); onClick(); }}
      className={`flex items-center gap-4 px-4 py-3 rounded-lg transition-colors duration-200 ${
        isActive ? 'bg-red-500 text-black font-bold shadow-lg' : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
      }`}
      aria-current={isActive ? 'page' : undefined}
    >
      {icon}
      <span className="hidden lg:inline">{label}</span>
    </a>
);

const BottomNavItem = forwardRef<HTMLButtonElement, { icon: React.ReactElement<{ className?: string }>; label: string; isActive: boolean; onClick: () => void; }>(({ icon, label, isActive, onClick }, ref) => (
    <button
        ref={ref}
        onClick={onClick}
        className={`flex flex-col items-center justify-center gap-1 w-full h-16 rounded-lg transition-colors duration-200 ${
            isActive ? 'text-red-500' : 'text-gray-400 hover:bg-gray-800'
        }`}
    >
        {React.cloneElement(icon, { className: 'w-6 h-6' })}
        <span className="text-xs font-medium">{label}</span>
    </button>
));

const viewTitles = {
    dashboard: 'Dashboard',
    checkin: 'Check-in',
    clients: 'Clientes',
    calendar: 'Agenda',
    plans: 'Planos',
    admin: 'Configurações',
};

const MainApp = () => {
    const { view, setView, viewHistory, goBack, setPendingAction } = useUiStore();
    const { currentUser, isDemoMode, logout } = useAuthStore();
    const { data: notifications = [] } = useNotifications();
    const { mutate: markAsRead } = useMarkNotificationRead();
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
    const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
    const notificationsPanelRef = useRef<HTMLDivElement>(null);
    const moreMenuRef = useRef<HTMLDivElement>(null);
    const moreButtonRef = useRef<HTMLButtonElement>(null);

    const handleLogout = async () => {
        if (!isDemoMode) {
            await api.auth.logout();
        }
        logout();
        queryClient.clear();
        setView('dashboard');
    };
    
    // Permission Check Helper
    const hasPermission = (permission: keyof StaffPermissions): boolean => {
        // If user is an owner (no business_owner_id implied, or based on role/data structure), allow all.
        // For simplicity, assuming if no explicit permissions are set, they are owner/admin.
        if (!currentUser?.active_permissions) return true;
        return !!currentUser.active_permissions[permission];
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (notificationsPanelRef.current && !notificationsPanelRef.current.contains(event.target as Node)) {
                setIsNotificationsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
      
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node) &&
                moreButtonRef.current && !moreButtonRef.current.contains(event.target as Node)
            ) {
                setIsMoreMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const renderContent = () => {
        switch (view) {
          case 'dashboard': return hasPermission('view_dashboard') ? <Dashboard /> : <div className="p-8 text-center text-gray-500">Acesso não autorizado.</div>;
          case 'checkin': return hasPermission('view_calendar') ? <CheckinPage /> : <div className="p-8 text-center text-gray-500">Acesso não autorizado.</div>;
          case 'clients': return hasPermission('view_clients') ? <ClientManager /> : <div className="p-8 text-center text-gray-500">Acesso não autorizado.</div>;
          case 'calendar': return hasPermission('view_calendar') ? <AppointmentCalendar /> : <div className="p-8 text-center text-gray-500">Acesso não autorizado.</div>;
          case 'plans': return hasPermission('manage_plans') ? <PlansPage /> : <div className="p-8 text-center text-gray-500">Acesso não autorizado.</div>;
          case 'admin': return <SettingsPage />; // Settings page handles its own sub-permissions or is open for profile edits
          default: return <Dashboard />;
        }
    };
    
    const handleNotificationClick = (n: Notification) => {
        if (!n.is_read) {
            markAsRead(n.id);
        }
        
        if (n.client_id) {
            let tab: 'personal' | 'address' | 'pets' | 'portal' = 'personal';
            if (n.type === NotificationType.PROFILE_UPDATE) {
                tab = 'address';
            } else if (n.type === NotificationType.TRAVEL_ADDED || n.type === NotificationType.PLAN_CHANGE_REQUEST) {
                tab = 'personal';
            }

            setPendingAction({ type: 'OPEN_CLIENT', clientId: n.client_id, tab });
            setView('clients');
            setIsNotificationsOpen(false);
        }
    };
    
    const handleMarkAllRead = () => {
        markAsRead(undefined); 
    };

    const getNotificationIcon = (type: NotificationType) => {
        switch(type) {
            case NotificationType.TRAVEL_ADDED: return <PlaneIcon className="w-5 h-5 text-blue-400" />;
            case NotificationType.PLAN_CHANGE_REQUEST: return <ClipboardList className="w-5 h-5 text-yellow-400" />;
            case NotificationType.PROFILE_UPDATE: return <UserIcon className="w-5 h-5 text-green-400" />;
            case NotificationType.APPOINTMENT_COMPLETED: return <CheckIcon className="w-5 h-5 text-purple-400" />;
            default: return <InfoIcon className="w-5 h-5 text-gray-400" />;
        }
    };

    const unreadNotificationsCount = useMemo(() => notifications.filter(n => !n.is_read).length, [notifications]);

    return (
        <>
            {isDemoMode && (
              <div className="fixed top-0 left-0 right-0 bg-yellow-500/20 border-b border-yellow-600/30 text-yellow-200 text-center text-sm p-2 z-50 flex items-center justify-center gap-4">
                <span>Você está no modo de demonstração.</span>
                <button onClick={handleLogout} className="font-bold underline hover:text-white">
                  Sair da Demonstração
                </button>
              </div>
            )}
            <div className={`flex h-screen bg-black text-white ${isDemoMode ? 'pt-9' : ''}`}>
              <aside className="hidden md:flex w-20 lg:w-64 bg-gray-900 flex-col border-r border-gray-800 transition-all duration-300">
                <div className="p-2 lg:p-4">
                   <Logo onClick={() => setView('dashboard')} iconOnly className="block lg:hidden" />
                   <Logo onClick={() => setView('dashboard')} className="hidden lg:block" />
                </div>
                <nav className="flex-1 px-2 lg:px-4 space-y-2">
                  {hasPermission('view_dashboard') && <NavItem icon={<DashboardIcon />} label="Dashboard" isActive={view === 'dashboard'} onClick={() => setView('dashboard')} />}
                  {hasPermission('view_calendar') && <NavItem icon={<ClipboardCheckIcon />} label="Check-in" isActive={view === 'checkin'} onClick={() => setView('checkin')} />}
                  {hasPermission('view_clients') && <NavItem icon={<ClientsIcon />} label="Clientes" isActive={view === 'clients'} onClick={() => setView('clients')} />}
                  {hasPermission('view_calendar') && <NavItem icon={<CalendarIcon />} label="Agenda" isActive={view === 'calendar'} onClick={() => setView('calendar')} />}
                  {hasPermission('manage_plans') && <NavItem icon={<PlanIcon />} label="Planos" isActive={view === 'plans'} onClick={() => setView('plans')} />}
                  <NavItem icon={<AdminIcon />} label="Configurações" isActive={view === 'admin'} onClick={() => setView('admin')} />
                </nav>
                <div className="p-2 lg:p-4 border-t border-gray-700/50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center font-bold text-black">
                      {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : '?'}
                    </div>
                    <div className="flex-1 hidden lg:block">
                      <p className="font-semibold text-sm text-white truncate">{currentUser?.name}</p>
                      <p className="text-xs text-gray-400 truncate">{currentUser?.email}</p>
                    </div>
                    <button onClick={handleLogout} className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors">
                      <LogOutIcon />
                    </button>
                  </div>
                </div>
              </aside>
              <main className="flex-1 flex flex-col overflow-hidden">
                 <header className="p-4 md:p-6 lg:p-8 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      {viewHistory.length > 0 && (
                        <button onClick={goBack} className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-full transition-colors">
                          <ChevronLeftIcon className="w-6 h-6"/>
                        </button>
                      )}
                      <h1 className="md:hidden text-2xl font-bold text-white">{viewTitles[view]}</h1>
                    </div>
                    <div className="relative" ref={notificationsPanelRef}>
                        <button onClick={() => setIsNotificationsOpen(prev => !prev)} className="relative p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-full transition-colors">
                            <BellIcon />
                            {unreadNotificationsCount > 0 && (
                                <span className="absolute top-0 right-0 block h-3 w-3 rounded-full bg-red-500 ring-2 ring-black pulse-notification" />
                            )}
                        </button>
                        {isNotificationsOpen && (
                            <div className="absolute top-full right-0 mt-2 w-80 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl z-20 animate-fade-in-fast">
                                <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                                    <h3 className="font-semibold text-white">Notificações</h3>
                                    {unreadNotificationsCount > 0 && (
                                        <button onClick={handleMarkAllRead} className="text-xs text-red-400 hover:text-red-300 hover:underline">
                                            Ler todas
                                        </button>
                                    )}
                                </div>
                                <div className="max-h-96 overflow-y-auto no-scrollbar">
                                    {notifications.length > 0 ? notifications.map(n => (
                                        <div 
                                            key={n.id} 
                                            onClick={() => handleNotificationClick(n)}
                                            className={`p-4 border-b border-gray-700/50 transition-all duration-200 cursor-pointer hover:bg-gray-700/50 ${!n.is_read ? 'bg-red-500/5' : 'opacity-70 hover:opacity-100'}`}
                                        >
                                            <div className="flex gap-3">
                                                <div className="mt-1 shrink-0">
                                                    {getNotificationIcon(n.type)}
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-start gap-2">
                                                        <p className={`text-sm ${!n.is_read ? 'text-white font-semibold' : 'text-gray-300'}`}>{n.title}</p>
                                                        {!n.is_read && <span className="w-2 h-2 rounded-full bg-red-500 shrink-0 mt-1.5"></span>}
                                                    </div>
                                                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">{n.message}</p>
                                                    <p className="text-xs text-gray-500 mt-2">{new Date(n.created_at).toLocaleString('pt-BR')}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )) : <p className="p-8 text-center text-sm text-gray-500">Nenhuma notificação.</p>}
                                </div>
                            </div>
                        )}
                    </div>
                 </header>
                <div className="flex-1 overflow-y-auto no-scrollbar px-4 md:px-6 lg:px-8 pb-20 md:pb-8">
                  {renderContent()}
                </div>
              </main>
            </div>
            
            <div className="md:hidden fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 z-40 animate-slide-in-bottom">
                <div className="flex justify-around items-center">
                    {hasPermission('view_dashboard') && <BottomNavItem icon={<DashboardIcon />} label="Dashboard" isActive={view === 'dashboard'} onClick={() => setView('dashboard')} />}
                    {hasPermission('view_calendar') && <BottomNavItem icon={<ClipboardCheckIcon />} label="Check-in" isActive={view === 'checkin'} onClick={() => setView('checkin')} />}
                    {hasPermission('view_clients') && <BottomNavItem icon={<ClientsIcon />} label="Clientes" isActive={view === 'clients'} onClick={() => setView('clients')} />}
                    {hasPermission('view_calendar') && <BottomNavItem icon={<CalendarIcon />} label="Agenda" isActive={view === 'calendar'} onClick={() => setView('calendar')} />}
                    <BottomNavItem ref={moreButtonRef} icon={<MoreVerticalIcon />} label="Mais" isActive={isMoreMenuOpen || view === 'plans' || view === 'admin'} onClick={() => setIsMoreMenuOpen(prev => !prev)} />
                </div>
            </div>
    
            {isMoreMenuOpen && (
                <div ref={moreMenuRef} className="md:hidden fixed bottom-[72px] right-2 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl z-50 w-48 animate-grow-up">
                    <nav className="p-2 space-y-1">
                        {hasPermission('manage_plans') && <button onClick={() => { setView('plans'); setIsMoreMenuOpen(false); }} className={`flex items-center gap-3 w-full p-3 rounded-lg text-left transition-colors text-base ${view === 'plans' ? 'bg-red-500 text-black font-semibold' : 'hover:bg-gray-700 text-gray-200'}`}><PlanIcon className="w-5 h-5"/>Planos</button>}
                        <button onClick={() => { setView('admin'); setIsMoreMenuOpen(false); }} className={`flex items-center gap-3 w-full p-3 rounded-lg text-left transition-colors text-base ${view === 'admin' ? 'bg-red-500 text-black font-semibold' : 'hover:bg-gray-700 text-gray-200'}`}><AdminIcon className="w-5 h-5"/>Configurações</button>
                        <div className="!my-2 border-t border-gray-700/50"></div>
                        <button onClick={() => { handleLogout(); setIsMoreMenuOpen(false); }} className="flex items-center gap-3 w-full p-3 rounded-lg text-left transition-colors text-base text-red-400 hover:bg-red-500/10"><LogOutIcon className="w-5 h-5"/>Sair</button>
                    </nav>
                </div>
            )}
        </>
    );
}


function App() {
  const { authState, authView, setAuthState, setAuthView, setCurrentUser, loginDemo, isDemoMode } = useAuthStore();
  const { toasts, closeToast, setView } = useUiStore();
  const [locationHash, setLocationHash] = useState(() => window.location.hash);

  useEffect(() => {
    const handleHashChange = () => setLocationHash(window.location.hash);
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (isDemoMode) {
        setAuthState('loggedIn');
        return;
    }

    const { data: { subscription } } = api.auth.onAuthStateChange(async (event, session) => {
      if (session) {
        const user = session.user;
        const profile: User = {
          id: user.id, email: user.email || '', name: user.user_metadata.name || 'Novo Usuário', role: user.user_metadata.role || UserRole.ADESTRADOR,
        };
        setCurrentUser(profile);
        setAuthState('loggedIn');
        if (event === 'SIGNED_IN') {
            setView('dashboard');
        }
      } else {
        setCurrentUser(null);
        setAuthState('landing');
      }
    });
    return () => subscription.unsubscribe();
  }, [setCurrentUser, setAuthState, isDemoMode, setView]);

  const handleNavigateToAuth = (view: 'login' | 'register') => {
    setAuthView(view);
    setAuthState('auth');
  };

  const handleDemoLogin = () => {
      setView('dashboard');
      loginDemo();
  };

  const portalAccessKey = useMemo(() => {
    // Decode the URL to handle cases where link sharing encodes characters
    // e.g. #portal%2F1234 instead of #portal/1234
    const hash = decodeURIComponent(locationHash);
    
    // More robust regex to catch the ID regardless of slight variations in slashes
    const match = hash.match(/#\/?portal\/([a-zA-Z0-9-]+)/);
    
    if (match && match[1]) {
        return match[1];
    }
    return null;
  }, [locationHash]);

  if (portalAccessKey) {
    return (
        <QueryClientProvider client={queryClient}>
            <CustomerPortal accessKey={portalAccessKey} />
        </QueryClientProvider>
    );
  }
  
  if (authState === 'loading' || authState === 'loggingOut') {
    return <div className="flex h-screen w-screen items-center justify-center bg-black text-white"><Logo className="animate-loading-pulse" /></div>
  }
  if (authState === 'landing') {
    return <LandingPage onNavigateToAuth={handleNavigateToAuth} onEnterDemoMode={handleDemoLogin} />
  }
  if (authState === 'auth') {
    return <AuthPage onLogin={api.auth.login} onRegister={api.auth.register} initialView={authView} onBackToLanding={() => setAuthState('landing')} onEnterDemoMode={handleDemoLogin} />
  }
  if (authState === 'loggedIn') {
    return (
        <>
            <MainApp />
            {toasts.map(toast => <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => closeToast(toast.id)} />)}
        </>
    );
  }
  return null;
}

export default App;