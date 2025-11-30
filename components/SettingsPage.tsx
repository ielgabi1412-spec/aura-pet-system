
import React, { useState, useEffect } from 'react';
import { User, StaffMember, StaffPermissions } from '../types';
import { DeleteIcon, InfoIcon, UserIcon, BellIcon, HelpIcon, DocumentIcon, LinkIcon, CheckIcon, ExportIcon, PreferencesIcon, BusinessIcon, CalendarIcon as CalendarSettingsIcon, EditIcon } from './icons';
import { useAuthStore, useSaveUser, useDeleteCurrentUser, usePlans, useClients, useAppointments, useGroups, useUiStore, useStaff, useInviteStaff, useUpdateStaff, useDeleteStaff } from '../hooks';
import { Calendar as GoogleCalendarIcon, Briefcase, Shield, Clock } from 'lucide-react';
import { Modal } from './ui/Modal';

type SettingsView = 'profile' | 'preferences' | 'notifications' | 'integrations' | 'help' | 'export' | 'team';

const HelpCenter = () => {
    return (
        <div className="space-y-6">
            <h3 className="text-xl font-semibold text-white mb-2">Central de Ajuda</h3>
            <div className="space-y-4 text-gray-300">
                <section>
                    <h4 className="font-semibold text-red-500 mb-2">Perguntas Frequentes (FAQ)</h4>
                    <details className="bg-gray-700/50 p-3 rounded-lg cursor-pointer">
                        <summary className="font-medium">Como eu adiciono um novo cliente?</summary>
                        <p className="mt-2 text-sm text-gray-400">Vá para a seção "Clientes" no menu lateral, clique no botão "Novo Cliente" e preencha o formulário com as informações do cliente e seus pets.</p>
                    </details>
                    <details className="bg-gray-700/50 p-3 rounded-lg cursor-pointer mt-2">
                        <summary className="font-medium">É possível criar agendamentos recorrentes?</summary>
                        <p className="mt-2 text-sm text-gray-400">Sim. Ao criar ou editar um agendamento, você encontrará a seção "Recorrência". Lá você pode definir a frequência (diária, semanal, personalizada) e a data de término.</p>
                    </details>
                </section>
                <section>
                    <h4 className="font-semibold text-red-500 mb-2">Contato do Suporte</h4>
                    <p>Se você não encontrou a resposta para sua dúvida, entre em contato com nossa equipe de suporte.</p>
                    <div className="mt-2">
                        <p><strong>Email:</strong> <a href="mailto:suporte@aurapet.com" className="text-red-400 hover:underline">suporte@aurapet.com</a></p>
                        <p><strong>Telefone:</strong> (XX) XXXX-XXXX (Seg-Sex, 9h-18h)</p>
                    </div>
                </section>
            </div>
        </div>
    );
};

const SettingsPage: React.FC = () => {
    const [activeView, setActiveView] = useState<SettingsView>('profile');
    
    const renderContent = () => {
        switch(activeView) {
            case 'profile': return <ProfileSettings />;
            case 'preferences': return <PreferencesSettings />;
            case 'team': return <TeamSettings />;
            case 'notifications': return <NotificationSettings />;
            case 'integrations': return <IntegrationsSettings />;
            case 'export': return <DataExportSettings />;
            case 'help': return <HelpCenter />;
            default: return null;
        }
    };

    const NavItem: React.FC<{ view: SettingsView, icon: React.ReactNode, label: string }> = ({ view, icon, label }) => (
        <button 
            onClick={() => setActiveView(view)}
            className={`flex items-center gap-3 w-full p-3 rounded-lg text-left transition-colors ${activeView === view ? 'bg-red-500 text-black font-semibold' : 'hover:bg-gray-700 text-gray-200'}`}
        >
            {icon}
            {label}
        </button>
    );

    return (
        <div className="space-y-8 animate-fade-in">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Configurações</h2>
            <div className="flex flex-col md:flex-row gap-8">
                <aside className="w-full md:w-1/3 lg:w-1/4">
                    <nav className="space-y-2">
                        <NavItem view="profile" icon={<UserIcon className="w-5 h-5"/>} label="Meu Perfil" />
                        <NavItem view="preferences" icon={<PreferencesIcon className="w-5 h-5"/>} label="Preferências" />
                        <NavItem view="team" icon={<BusinessIcon className="w-5 h-5"/>} label="Equipe" />
                        <NavItem view="notifications" icon={<BellIcon className="w-5 h-5"/>} label="Notificações" />
                        <NavItem view="integrations" icon={<LinkIcon className="w-5 h-5"/>} label="Integrações" />
                        <NavItem view="export" icon={<ExportIcon className="w-5 h-5"/>} label="Exportar Dados" />
                        <NavItem view="help" icon={<HelpIcon className="w-5 h-5"/>} label="Ajuda e Suporte" />
                    </nav>
                </aside>
                <main className="flex-1">
                    <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 md:p-6 min-h-[400px]">
                        {renderContent()}
                    </div>
                </main>
            </div>
        </div>
    );
};

const ProfileSettings = () => {
    const { currentUser } = useAuthStore();
    const { mutate: saveUser } = useSaveUser();
    const { mutate: deleteCurrentUser } = useDeleteCurrentUser();
    const [name, setName] = useState(currentUser?.name || '');
    const [email] = useState(currentUser?.email || '');
    const [phone, setPhone] = useState(currentUser?.phone || '');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    
    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        saveUser({ name, phone });
    };

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let input = e.target.value.replace(/\D/g, '').substring(0, 11);
        const size = input.length;

        if (size === 0) input = '';
        else if (size <= 2) input = `(${input}`;
        else if (size <= 6) input = `(${input.substring(0, 2)}) ${input.substring(2)}`;
        else if (size <= 10) input = `(${input.substring(0, 2)}) ${input.substring(2, 6)}-${input.substring(6)}`;
        else input = `(${input.substring(0, 2)}) ${input.substring(2, 7)}-${input.substring(7)}`;
        setPhone(input);
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();
        setPasswordError('');
        if (newPassword.length < 6) {
            setPasswordError('A nova senha deve ter no mínimo 6 caracteres.'); return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError('As novas senhas não coincidem.'); return;
        }
        saveUser({ password: newPassword }, {
            onSuccess: () => {
                setNewPassword(''); setConfirmPassword('');
                setIsPasswordModalOpen(false);
            }
        });
    };

    const openPasswordModal = () => {
        setPasswordError('');
        setNewPassword('');
        setConfirmPassword('');
        setIsPasswordModalOpen(true);
    };

    const handleDeleteAccount = () => {
        if (window.confirm("Isso é permanente. Tem certeza?")) {
            deleteCurrentUser();
        }
    };

    return (
        <>
            <div className="space-y-8 divide-y divide-gray-700">
                <section>
                    <h3 className="text-xl font-semibold text-white mb-4">Dados Pessoais</h3>
                    <form onSubmit={handleProfileUpdate} className="space-y-4 max-w-lg">
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Nome</label><input type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"/></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">E-mail</label><input type="email" value={email} disabled className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-gray-400 cursor-not-allowed"/></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Telefone</label><input type="tel" value={phone} onChange={handlePhoneChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition" placeholder="(XX) XXXXX-XXXX" maxLength={15}/></div>
                        <div className="flex justify-end"><button type="submit" className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 transition-colors">Salvar Alterações</button></div>
                    </form>
                </section>
                <section className="pt-8">
                    <h3 className="text-xl font-semibold text-white mb-4">Alterar Senha</h3>
                    <p className="text-gray-400 text-sm mb-4">Para sua segurança, recomendamos o uso de uma senha forte que você não utiliza em outros lugares.</p>
                    <div className="flex justify-start">
                        <button onClick={openPasswordModal} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">
                            Alterar Senha
                        </button>
                    </div>
                </section>
                <section className="pt-8">
                    <h3 className="text-xl font-semibold text-red-500 flex items-center gap-2"><InfoIcon /> Excluir Conta</h3>
                    <p className="text-gray-400 text-sm my-4">Esta ação removerá permanentemente sua conta e todos os dados associados. Uma vez excluída, sua conta não poderá ser recuperada.</p>
                    <div className="flex justify-start">
                        <button onClick={() => setIsDeleteModalOpen(true)} className="flex items-center gap-2 bg-red-800 text-white font-bold py-2 px-4 rounded-lg hover:bg-red-700 transition-colors">
                            <DeleteIcon className="w-5 h-5"/>
                            Excluir Minha Conta
                        </button>
                    </div>
                </section>
            </div>
            <Modal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} title="Alterar Senha">
                <form onSubmit={handlePasswordChange} className="space-y-4">
                    <div><label className="block text-sm font-medium text-gray-300 mb-1">Nova Senha</label><input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/></div>
                    <div><label className="block text-sm font-medium text-gray-300 mb-1">Confirmar Nova Senha</label><input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/></div>
                    {passwordError && <p className="text-red-500 text-sm text-center">{passwordError}</p>}
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={() => setIsPasswordModalOpen(false)} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">Cancelar</button>
                        <button type="submit" className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 transition-colors">Salvar Nova Senha</button>
                    </div>
                </form>
            </Modal>
            <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title="Confirmar Exclusão da Conta">
                <div className="space-y-4">
                    <p className="text-gray-300">Você tem certeza de que deseja excluir sua conta? Esta ação é <strong className="font-bold text-red-500">permanente</strong>.</p>
                    <p className="text-gray-400 text-sm">Todos os seus dados (clientes, planos, agendamentos) serão apagados e não poderão ser recuperados.</p>
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={() => setIsDeleteModalOpen(false)} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">Cancelar</button>
                        <button type="button" onClick={handleDeleteAccount} className="bg-red-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-red-500 transition-colors">Sim, Excluir Conta</button>
                    </div>
                </div>
            </Modal>
        </>
    );
};

const PreferencesSettings = () => {
    const { currentUser } = useAuthStore();
    const { mutate: saveUser } = useSaveUser();
    const [formData, setFormData] = useState({
        business_name: currentUser?.business_name || '',
        professional_title: currentUser?.professional_title || '',
        calendar_default_view: currentUser?.calendar_default_view || 'month',
        appointment_default_duration: currentUser?.appointment_default_duration || 60,
        portal_welcome_message: currentUser?.portal_welcome_message || '',
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'appointment_default_duration' ? parseInt(value, 10) : value
        }));
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        saveUser(formData);
    };
    
    return (
        <form onSubmit={handleSave} className="space-y-8 divide-y divide-gray-700">
            <section>
                <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2"><BusinessIcon/> Informações do Negócio</h3>
                <p className="text-gray-400 text-sm mb-4">Estas informações podem ser usadas em relatórios e futuras faturas.</p>
                <div className="space-y-4 max-w-lg">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Nome do Negócio</label>
                        <input type="text" name="business_name" value={formData.business_name} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" placeholder="Ex: Adestramento Cão Feliz"/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Título Profissional</label>
                        <input type="text" name="professional_title" value={formData.professional_title} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" placeholder="Ex: Adestrador Comportamental"/>
                    </div>
                </div>
            </section>
            
            <section className="pt-8">
                <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2"><CalendarSettingsIcon/> Preferências da Agenda</h3>
                <div className="space-y-4 max-w-lg">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Visão Padrão da Agenda</label>
                        <select name="calendar_default_view" value={formData.calendar_default_view} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">
                            <option value="month">Mês</option>
                            <option value="week">Semana</option>
                            <option value="day">Dia</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Duração Padrão (minutos)</label>
                        <input type="number" name="appointment_default_duration" value={formData.appointment_default_duration} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" min="15" step="5"/>
                    </div>
                </div>
            </section>
            
            <section className="pt-8">
                <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2"><UserIcon/> Portal do Cliente</h3>
                <div className="space-y-4 max-w-lg">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Mensagem de Boas-Vindas</label>
                        <textarea name="portal_welcome_message" value={formData.portal_welcome_message} onChange={handleChange} rows={4} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" placeholder="Esta mensagem aparecerá no topo do portal de cada cliente."></textarea>
                    </div>
                </div>
            </section>

            <div className="pt-8 flex justify-end">
                <button type="submit" className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 transition-colors">
                    Salvar Preferências
                </button>
            </div>
        </form>
    );
};


const NotificationSettings = () => {
    const Toggle = ({ label }: { label: string }) => (<div className="flex items-center justify-between bg-gray-700/50 p-3 rounded-lg"><span className="text-gray-200">{label}</span><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" value="" className="sr-only peer" defaultChecked /><div className="w-11 h-6 bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-red-500/50 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-500"></div></label></div>);
    return (<div className="space-y-6 max-w-lg"><h3 className="text-xl font-semibold text-white mb-2">Preferências de Notificação</h3><p className="text-gray-400 text-sm mb-4">Gerencie como você recebe as notificações do sistema.</p><div className="space-y-3"><Toggle label="Lembretes de agendamento por e-mail" /><Toggle label="Confirmação de check-in" /><Toggle label="Resumo diário de atividades" /></div><div className="flex justify-end pt-4"><button className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 transition-colors">Salvar Preferências</button></div></div>);
};

const IntegrationsSettings = () => {
    const { currentUser } = useAuthStore();
    const { isGoogleSyncEnabled, setIsGoogleSyncEnabled, showToast } = useUiStore();

    const handleGoogleConnect = () => {
        if (!currentUser || !currentUser.email) {
            showToast('Não foi possível verificar seu e-mail para a integração.', 'info');
            return;
        }

        const userEmailDomain = currentUser.email.toLowerCase().split('@')[1];

        if (userEmailDomain === 'gmail.com' || userEmailDomain === 'googlemail.com') {
            // In a real app, this would trigger OAuth flow.
            const newStatus = !isGoogleSyncEnabled;
            setIsGoogleSyncEnabled(newStatus);
            showToast(`Sincronização com Google Agenda ${newStatus ? 'ativada' : 'desativada'}.`, 'success');
        } else {
            showToast('A integração com o Google Agenda está disponível apenas para contas Google (gmail.com).', 'info');
        }
    };

    return (
        <div className="space-y-6">
            <h3 className="text-xl font-semibold text-white mb-2">Integrações</h3>
            <div className="bg-gray-700/50 p-4 rounded-lg flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <GoogleCalendarIcon className="w-6 h-6 text-blue-400"/>
                    <div>
                        <h4 className="font-semibold text-white">Google Agenda</h4>
                        <p className="text-sm text-gray-400">Sincronize seus agendamentos.</p>
                    </div>
                </div>
                <button onClick={handleGoogleConnect} className={`px-4 py-2 rounded-lg font-semibold text-sm ${isGoogleSyncEnabled ? 'bg-red-600 text-white' : 'bg-gray-600 text-white'}`}>
                    {isGoogleSyncEnabled ? 'Desconectar' : 'Conectar'}
                </button>
            </div>
        </div>
    );
};

const DataExportSettings = () => {
    const { data: clients } = useClients();
    const { data: plans } = usePlans();
    const { data: appointments } = useAppointments();
    const { data: groups } = useGroups();

    const exportToJson = (data: any, fileName: string) => {
        const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
            JSON.stringify(data, null, 2)
        )}`;
        const link = document.createElement("a");
        link.href = jsonString;
        link.download = `${fileName}.json`;
        link.click();
    };

    const convertToCsv = (data: any[]) => {
        if (data.length === 0) return '';
        const headers = Object.keys(data[0]);
        const csvRows = [headers.join(',')];
        for (const row of data) {
            const values = headers.map(header => {
                let value = row[header];
                if (value === null || value === undefined) {
                    value = '';
                } else if (typeof value === 'object') {
                    value = JSON.stringify(value);
                }
                const stringValue = String(value);
                if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
                    return `"${stringValue.replace(/"/g, '""')}"`;
                }
                return stringValue;
            });
            csvRows.push(values.join(','));
        }
        return csvRows.join('\n');
    }

    const exportToCsv = (data: any[], fileName: string) => {
        const csvString = convertToCsv(data);
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `${fileName}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    const ExportCard: React.FC<{ title: string, data?: any[]}> = ({ title, data }) => (
        <div className="bg-gray-700/50 p-4 rounded-lg flex items-center justify-between">
            <h4 className="font-semibold text-white">{title}</h4>
            <div className="flex gap-2">
                <button onClick={() => data && exportToCsv(data, title.toLowerCase().replace(/ /g, '_'))} disabled={!data || data.length === 0} className="bg-gray-600 text-white font-semibold py-1 px-3 rounded-lg text-sm hover:bg-gray-500 disabled:opacity-50">CSV</button>
                <button onClick={() => data && exportToJson(data, title.toLowerCase().replace(/ /g, '_'))} disabled={!data || data.length === 0} className="bg-gray-600 text-white font-semibold py-1 px-3 rounded-lg text-sm hover:bg-gray-500 disabled:opacity-50">JSON</button>
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            <h3 className="text-xl font-semibold text-white mb-2">Exportar Meus Dados</h3>
            <p className="text-sm text-gray-400">Faça o backup de suas informações a qualquer momento. Os dados serão exportados nos formatos JSON ou CSV.</p>
            <div className="space-y-3">
                <ExportCard title="Clientes" data={clients} />
                <ExportCard title="Planos" data={plans} />
                <ExportCard title="Agendamentos" data={appointments} />
                <ExportCard title="Grupos" data={groups} />
            </div>
        </div>
    );
};

const PERMISSION_LABELS: Record<keyof StaffPermissions, string> = {
    view_dashboard: "Ver Dashboard",
    view_clients: "Ver Clientes",
    edit_clients: "Editar Clientes",
    view_calendar: "Ver Agenda",
    edit_calendar: "Editar Agenda",
    manage_plans: "Gerenciar Planos",
};

const StaffFormModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    staffMember: StaffMember | null;
}> = ({ isOpen, onClose, staffMember }) => {
    const { mutate: inviteStaff, isPending: isInviting } = useInviteStaff();
    const { mutate: updateStaff, isPending: isUpdating } = useUpdateStaff();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [permissions, setPermissions] = useState<StaffPermissions>({});

    useEffect(() => {
        if (staffMember) {
            setName(staffMember.staff_name);
            setEmail(staffMember.staff_email);
            setPermissions(staffMember.permissions || {});
        } else {
            setName('');
            setEmail('');
            setPermissions({});
        }
    }, [staffMember, isOpen]);

    const handlePermissionChange = (perm: keyof StaffPermissions) => {
        setPermissions(prev => ({ ...prev, [perm]: !prev[perm] }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (staffMember) {
            updateStaff({ staffId: staffMember.id, permissions });
        } else {
            inviteStaff({ name, email, permissions });
        }
        onClose();
    };
    
    const isPending = isInviting || isUpdating;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={staffMember ? 'Editar Membro da Equipe' : 'Convidar Novo Membro'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Nome Completo</label>
                    <input type="text" value={name} onChange={e => setName(e.target.value)} required disabled={!!staffMember} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 disabled:opacity-70 disabled:cursor-not-allowed"/>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} required disabled={!!staffMember} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 disabled:opacity-70 disabled:cursor-not-allowed"/>
                </div>

                <fieldset>
                    <legend className="text-sm font-medium text-gray-300 mb-2">Permissões</legend>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Object.keys(PERMISSION_LABELS).map(key => (
                             <label key={key} className="flex items-center gap-2 bg-gray-700/50 p-3 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={!!permissions[key as keyof StaffPermissions]}
                                    onChange={() => handlePermissionChange(key as keyof StaffPermissions)}
                                    className="w-4 h-4 text-red-600 bg-gray-900 border-gray-500 rounded focus:ring-red-500"
                                />
                                <span className="text-sm text-white">{PERMISSION_LABELS[key as keyof StaffPermissions]}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                 <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500">Cancelar</button>
                    <button type="submit" disabled={isPending} className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 disabled:opacity-50">
                        {isPending ? 'Salvando...' : (staffMember ? 'Salvar Alterações' : 'Enviar Convite')}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

const TeamSettings = () => {
    const { data: staff = [], isLoading } = useStaff();
    const { mutate: deleteStaff } = useDeleteStaff();
    
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
    const [staffToDelete, setStaffToDelete] = useState<StaffMember | null>(null);

    const handleEdit = (staffMember: StaffMember) => {
        setSelectedStaff(staffMember);
        setIsFormOpen(true);
    };

    const handleInvite = () => {
        setSelectedStaff(null);
        setIsFormOpen(true);
    };

    const handleDelete = () => {
        if (staffToDelete) {
            deleteStaff(staffToDelete.staff_user_id);
            setStaffToDelete(null);
        }
    };

    const getPermissionsList = (permissions: StaffPermissions) => {
        if (!permissions) return [];
        return Object.entries(permissions)
            .filter(([, value]) => value)
            .map(([key]) => PERMISSION_LABELS[key as keyof StaffPermissions]);
    };

    const StaffStatusBadge = ({ status }: { status?: 'pending' | 'active' }) => {
        // Mock logic: Se tem um ID de usuário real no sistema, assumimos que é ativo.
        // Num sistema real, isso viria do banco de dados.
        const displayStatus = status || 'active'; 
        const styles = displayStatus === 'active' 
            ? 'bg-green-500/20 text-green-400 border-green-500/30' 
            : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
        const label = displayStatus === 'active' ? 'Ativo' : 'Convite Pendente';

        return (
            <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${styles}`}>
                {label}
            </span>
        );
    };

    return (
        <>
            <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-semibold text-white">Gerenciamento da Equipe</h3>
                        <p className="text-sm text-gray-400">Adicione membros e gerencie suas permissões de acesso.</p>
                    </div>
                    <button onClick={handleInvite} className="bg-red-500 text-black font-bold py-2 px-4 rounded-lg hover:bg-red-400 transition-colors flex items-center gap-2">
                        <UserIcon className="w-5 h-5" />
                        Convidar Membro
                    </button>
                </div>
                
                {isLoading ? (
                    <div className="space-y-3">
                        {[1,2].map(i => <div key={i} className="h-24 bg-gray-700/30 rounded-lg animate-pulse"></div>)}
                    </div>
                ) : staff.length === 0 ? (
                    <div className="text-center py-12 text-gray-500 bg-gray-700/20 rounded-xl border border-gray-700/50">
                        <Briefcase className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p className="text-lg font-medium text-gray-400">Sua equipe está vazia.</p>
                        <p className="text-sm">Comece convidando alguém para colaborar com você.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4">
                        {staff.map(member => (
                            <div key={member.id} className="bg-gray-700/30 border border-gray-700 p-5 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-gray-600 transition-colors">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-1">
                                        <h4 className="font-bold text-white text-lg">{member.staff_name}</h4>
                                        <StaffStatusBadge status={member.status} />
                                    </div>
                                    <p className="text-sm text-gray-400 flex items-center gap-2 mb-3">
                                        <LinkIcon className="w-3 h-3" /> {member.staff_email}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {getPermissionsList(member.permissions).length > 0 ? (
                                            getPermissionsList(member.permissions).map(perm => (
                                                <span key={perm} className="text-xs bg-gray-800 text-gray-300 px-2 py-1 rounded border border-gray-600">
                                                    {perm}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-xs text-gray-500 italic">Sem permissões adicionais</span>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 self-end md:self-center">
                                    <button onClick={() => handleEdit(member)} className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-300 bg-gray-800 rounded-lg hover:bg-gray-700 hover:text-white transition-colors">
                                        <Shield className="w-4 h-4" /> Permissões
                                    </button>
                                    <button onClick={() => setStaffToDelete(member)} className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors" title="Remover Membro">
                                        <DeleteIcon className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            
            <StaffFormModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} staffMember={selectedStaff} />

            {staffToDelete && (
                 <Modal isOpen={!!staffToDelete} onClose={() => setStaffToDelete(null)} title="Confirmar Remoção">
                    <div className="space-y-4">
                        <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg flex items-start gap-3">
                            <InfoIcon className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                            <div>
                                <p className="text-red-200 font-medium">Esta ação é irreversível.</p>
                                <p className="text-red-300/80 text-sm mt-1">O usuário perderá imediatamente o acesso a todos os dados da sua empresa.</p>
                            </div>
                        </div>
                        <p className="text-gray-300">
                            Tem certeza que deseja remover <strong>{staffToDelete.staff_name}</strong> da sua equipe?
                        </p>
                        <div className="flex justify-end gap-3 pt-4 border-t border-gray-700">
                            <button type="button" onClick={() => setStaffToDelete(null)} className="px-4 py-2 rounded-lg text-gray-300 hover:bg-gray-700 font-medium transition-colors">Cancelar</button>
                            <button type="button" onClick={handleDelete} className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 font-bold shadow-lg shadow-red-900/20 transition-colors">Sim, Remover Membro</button>
                        </div>
                    </div>
                </Modal>
            )}
        </>
    );
};

export default SettingsPage;
