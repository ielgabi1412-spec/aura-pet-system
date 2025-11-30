import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Client, Pet, ClientStatus, Group, Plan, PlanCategory, Appointment, AppointmentStatus, PlanFrequency } from '../types';
import { PlusIcon, DeleteIcon, CloseIcon, ReportsIcon, EditIcon, LinkIcon, ChevronLeftIcon, ChevronRightIcon, GroupIconComponent, EyeIcon, InfoIcon, WhatsAppIcon, CopyIcon, CheckIcon } from './icons';
import { useUiStore, useClients, usePlans, useAppointments, useGroups, useSaveClient, useDeleteClient, useSaveGroup, useDeleteGroup, usePlanCategories } from '../hooks';
import { Modal } from './ui/Modal';
import { ReportModal } from './ui/ReportModal';
import { ClientDetailsModal } from './ClientDetailsModal';
import { generateUUID, toLocalISOString, parseLocalDate, getPublicUrl } from '../lib/utils';

const getStatusBadge = (status: ClientStatus | string) => {
    switch(status) {
        case ClientStatus.ACTIVE: return 'bg-green-500/20 text-green-400';
        case ClientStatus.INACTIVE: return 'bg-red-500/20 text-red-400';
        case ClientStatus.TRAVELING: return 'bg-blue-500/20 text-blue-400';
        default: return 'bg-gray-500/20 text-gray-400';
    }
}

const dogBreeds = [
    "SRD (Sem Raça Definida)", "Affenpinscher", "Afghan Hound", "Airedale Terrier", "Akita", "Akita Americano", "Malamute do Alasca", "American Bully", "American Staffordshire Terrier",
    "Australian Cattle Dog", "Australian Shepherd", "Basenji", "Basset Hound", "Beagle", "Bernese Mountain Dog", "Bichon Frisé", "Border Collie", "Boston Terrier", "Boxer",
    "Buldogue Campeiro", "Buldogue Francês", "Buldogue Inglês", "Bull Terrier", "Cane Corso", "Cavalier King Charles Spaniel", "Chihuahua", "Chow Chow", "Cocker Spaniel Inglês",
    "Collie", "Dachshund", "Dálmata", "Doberman", "Dogo Argentino", "Dogue Alemão", "Fila Brasileiro", "Golden Retriever", "Greyhound", "Husky Siberiano", "Jack Russell Terrier",
    "Labrador Retriever", "Lhasa Apso", "Lulu da Pomerânia", "Maltês", "Mastiff", "Pastor Alemão", "Pastor Belga Malinois", "Pastor Branco Suíço", "Pequinês", "Pinscher Miniatura",
    "Pit Bull", "Pointer Inglês", "Poodle", "Pug", "Rottweiler", "Samoieda", "São Bernardo", "Schnauzer", "Setter Irlandês", "Shar-Pei", "Shiba Inu", "Shih Tzu",
    "Staffordshire Bull Terrier", "Terra Nova", "Weimaraner", "Welsh Corgi Pembroke", "West Highland White Terrier", "Whippet", "Yorkshire Terrier"
];

interface ConfirmationModalProps { isOpen: boolean; onClose: () => void; onConfirm: () => void; title: string; children: React.ReactNode; }
const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, children }) => (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
        <div className="space-y-6">
            <div className="text-gray-300">{children}</div>
            <div className="flex justify-end gap-4 pt-4 border-t border-gray-700">
                <button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500">Cancelar</button>
                <button type="button" onClick={onConfirm} className="bg-red-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-red-500">Confirmar Exclusão</button>
            </div>
        </div>
    </Modal>
);

interface BreedSelectorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const BreedSelector: React.FC<BreedSelectorProps> = ({ value, onChange, disabled }) => {
  const [inputValue, setInputValue] = useState(value ?? '');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setInputValue(value ?? ''); }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        if (!dogBreeds.includes(inputValue)) {
          setInputValue(value ?? '');
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef, inputValue, value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    if (!isOpen) setIsOpen(true);
  };

  const handleSelectBreed = (breed: string) => {
    setInputValue(breed);
    onChange(breed);
    setIsOpen(false);
  };
  
  const handleBlur = () => {
    setTimeout(() => {
        if(wrapperRef.current && !wrapperRef.current.contains(document.activeElement)) {
            setIsOpen(false);
            if (!dogBreeds.includes(inputValue)) {
                setInputValue(value ?? '');
            }
        }
    }, 150);
  };

  const filteredBreeds = useMemo(() =>
    dogBreeds.filter(breed =>
      breed.toLowerCase().includes(inputValue.toLowerCase())
    ),
    [inputValue]
  );

  return (
    <div className="relative" ref={wrapperRef}>
      <input
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onFocus={() => setIsOpen(true)}
        onBlur={handleBlur}
        placeholder="Pesquisar raça..."
        disabled={disabled}
        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition disabled:opacity-70 disabled:cursor-not-allowed"
      />
      {isOpen && !disabled && (
        <ul className="absolute z-20 w-full mt-1 bg-gray-900 border border-gray-600 rounded-lg max-h-60 overflow-y-auto shadow-lg no-scrollbar">
          {filteredBreeds.length > 0 ? filteredBreeds.map(breed => (
            <li key={breed} onClick={() => handleSelectBreed(breed)} className="px-3 py-2 cursor-pointer hover:bg-gray-700">
              {breed}
            </li>
          )) : <li className="px-3 py-2 text-gray-400">Nenhuma raça encontrada</li>}
        </ul>
      )}
    </div>
  );
};

interface PortalAccessModalProps {
    isOpen: boolean;
    onClose: () => void;
    client: Client | null;
}

const PortalAccessModal: React.FC<PortalAccessModalProps> = ({ isOpen, onClose, client }) => {
    const showToast = useUiStore(state => state.showToast);
    const [message, setMessage] = useState('');
    const [portalUrl, setPortalUrl] = useState('');

    useEffect(() => {
        if (client && isOpen) {
            try {
                // Safeguard against null/undefined values to prevent crashes
                const name = client.name || 'Cliente';
                const firstName = name.split(' ')[0] || 'Cliente';
                const id = client.id || '';
                
                // Get safe public URL from utils
                const origin = getPublicUrl();
                
                const url = `${origin}/#portal/${id}`;
                setPortalUrl(url);
                
                const msg = `Olá, ${firstName}! 👋\n\nAqui está o seu link de acesso exclusivo ao Portal do Cliente Aura Pet.\n\n🔗 ${url}\n\nPor lá você consegue acompanhar seus agendamentos, histórico e manter seus dados atualizados.`;
                setMessage(msg);
            } catch (error) {
                console.error("Error generating portal message:", error);
                setMessage("Erro ao gerar link de acesso.");
            }
        }
    }, [client, isOpen]);

    const handleCopyLink = () => {
        if (!portalUrl) return;
        navigator.clipboard.writeText(portalUrl)
            .then(() => showToast('Link copiado!', 'success'))
            .catch(() => showToast('Erro ao copiar link.', 'info'));
    };

    const handleCopyMessage = () => {
        if (!message) return;
        navigator.clipboard.writeText(message)
            .then(() => showToast('Mensagem copiada!', 'success'))
            .catch(() => showToast('Erro ao copiar mensagem.', 'info'));
    };

    const handleWhatsApp = () => {
        const phoneStr = client?.phone || '';
        if (!phoneStr) {
            showToast('Cliente não possui telefone cadastrado.', 'info');
            return;
        }
        
        try {
            const phone = phoneStr.replace(/\D/g, '');
            const finalPhone = phone.length <= 11 ? `55${phone}` : phone;
            const encodedMessage = encodeURIComponent(message);
            window.open(`https://wa.me/${finalPhone}?text=${encodedMessage}`, '_blank');
        } catch (error) {
            console.error("Error opening WhatsApp:", error);
            showToast('Erro ao abrir WhatsApp.', 'error');
        }
    };

    if (!isOpen || !client) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Acesso ao Portal" maxWidth="max-w-lg">
            <div className="space-y-6">
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Mensagem Automática</label>
                    <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={8}
                        className="w-full bg-gray-700/50 border border-gray-600 rounded-lg p-3 text-sm text-gray-200 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition resize-none"
                    />
                </div>

                <div className="flex flex-col gap-3">
                    <button 
                        onClick={handleWhatsApp} 
                        className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-4 rounded-lg transition-colors shadow-lg shadow-green-900/20"
                    >
                        <WhatsAppIcon className="w-5 h-5" />
                        Enviar no WhatsApp
                    </button>
                    
                    <div className="grid grid-cols-2 gap-3">
                        <button 
                            onClick={handleCopyLink} 
                            className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                        >
                            <LinkIcon className="w-4 h-4" /> Copiar Link
                        </button>
                        <button 
                            onClick={handleCopyMessage} 
                            className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                        >
                            <CopyIcon className="w-4 h-4" /> Copiar Texto
                        </button>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

interface ClientFormModalProps { isOpen: boolean; onClose: () => void; client: Client | null; categories: PlanCategory[]; initialTab?: 'personal' | 'address' | 'pets' | 'portal' }
const ClientFormModal: React.FC<ClientFormModalProps> = ({ isOpen, onClose, client, categories, initialTab = 'personal' }) => {
    type Tab = 'personal' | 'address' | 'pets' | 'portal';
    const { data: plans = [] } = usePlans();
    const { mutate: saveClient } = useSaveClient();
    const showToast = useUiStore(state => state.showToast);
    
    const [planToConfirm, setPlanToConfirm] = useState<Plan | null>(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<Tab>(initialTab);
    
    const initialFormData = { name: '', phone: '', email: '', plan_id: null, pets: [], notes: '', status: ClientStatus.ACTIVE, discount: 0, travel_start_date: undefined, travel_end_date: undefined, portal_editing_enabled: false, portal_welcome_message: '', address_street: '', address_number: '', address_complement: '', address_neighborhood: '', address_city: '', address_state: '', address_zip_code: '', requested_plan_change: null };
    const [formData, setFormData] = useState<Omit<Client, 'user_id' | 'created_at' | 'id'>>(initialFormData);
    
    useEffect(() => { 
        if (client) { 
            setFormData({ ...initialFormData, ...client, plan_id: client.plan_id || null, discount: client.discount || 0, travel_start_date: client.travel_start_date ? new Date(client.travel_start_date) : undefined, travel_end_date: client.travel_end_date ? new Date(client.travel_end_date) : undefined }); 
        } else { 
            setFormData({ ...initialFormData, pets: [{ id: `new-pet-${generateUUID()}`, name: '', breed: '', size: 'Pequeno', weight: 0, behavior: '', age: 0, notes: '', birthdate_unknown: false }]}); 
        } 
        setActiveTab(initialTab); 
    }, [client, isOpen, initialTab]);
    
    const plansByCategory = useMemo(() => {
        const grouped: { [key: string]: Plan[] } = {};
        categories.forEach(cat => { grouped[cat.id] = []; });
        grouped['geral'] = [];

        plans.forEach(plan => {
            if (plan.category_id && grouped.hasOwnProperty(plan.category_id)) {
                grouped[plan.category_id].push(plan);
            } else {
                grouped['geral'].push(plan);
            }
        });
        return grouped;
    }, [plans, categories]);
    
    const categoryOrder = useMemo(() => {
        const orderedCategoryIds = categories.sort((a, b) => a.name.localeCompare(b.name)).map(c => c.id);
        const finalOrder = [...orderedCategoryIds];
        if (plansByCategory['geral'] && plansByCategory['geral'].length > 0) {
            finalOrder.push('geral');
        }
        return finalOrder.filter(id => plansByCategory[id] && plansByCategory[id].length > 0);
    }, [categories, plansByCategory]);

    const handlePlanSelection = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const planId = e.target.value;
        if (planId === (formData.plan_id || '')) return;
        const selectedPlan = plans.find(p => p.id === planId) || null;
        setPlanToConfirm(selectedPlan);
        setIsConfirmModalOpen(true);
    };

    const handleConfirmPlanChange = () => {
        const newPlanId = planToConfirm ? planToConfirm.id : null;
        setFormData(prev => ({ ...prev, plan_id: newPlanId }));
        setIsConfirmModalOpen(false);
        setPlanToConfirm(null);
    };

    const handleCancelPlanChange = () => {
        setIsConfirmModalOpen(false);
        setPlanToConfirm(null);
    };

    const handleApprovePlanRequest = () => {
        if (formData.requested_plan_change) {
            setFormData(prev => ({
                ...prev,
                plan_id: prev.requested_plan_change!.requested_plan_id,
                requested_plan_change: null
            }));
            showToast('Solicitação aprovada! Salve o cliente para confirmar.', 'success');
        }
    };

    const handleRejectPlanRequest = () => {
        setFormData(prev => ({
            ...prev,
            requested_plan_change: null
        }));
        showToast('Solicitação rejeitada.', 'info');
    };

    const formatPhone = (value: string) => {
        let input = value.replace(/\D/g, '').substring(0, 11);
        const size = input.length;
        if (size === 0) return '';
        if (size <= 2) return `(${input}`;
        if (size <= 6) return `(${input.substring(0, 2)}) ${input.substring(2)}`;
        if (size <= 10) return `(${input.substring(0, 2)}) ${input.substring(2, 6)}-${input.substring(6)}`;
        return `(${input.substring(0, 2)}) ${input.substring(2, 7)}-${input.substring(7)}`;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
            const { checked } = e.target as HTMLInputElement;
            setFormData(prev => ({ ...prev, [name]: checked }));
        } else if (name === 'phone') {
            setFormData(prev => ({ ...prev, phone: formatPhone(value) }));
        } else if (name === 'discount') {
            const parsed = parseFloat(value);
            setFormData(prev => ({ ...prev, [name]: isNaN(parsed) ? 0 : parsed }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };
    const handlePetChange = (index: number, e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { 
        const { name, value } = e.target; 
        const newPets = [...formData.pets]; 
        let finalValue: any = value;
        
        if (name === 'birthdate') {
            // Parse local date string to Date object to avoid UTC shift
            finalValue = value ? parseLocalDate(value).toISOString() : undefined;
        } else if (name === 'age' || name === 'weight') {
            const parsed = parseFloat(value);
            finalValue = isNaN(parsed) ? 0 : parsed;
        }
        
        newPets[index] = { ...newPets[index], [name]: finalValue }; 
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
    const handleBreedChange = (index: number, breed: string) => { const newPets = [...formData.pets]; newPets[index] = { ...newPets[index], breed }; setFormData(prev => ({ ...prev, pets: newPets })); };
    const handleAddPet = () => setFormData(prev => ({ ...prev, pets: [...prev.pets, { id: `new-pet-${generateUUID()}`, name: '', breed: '', size: 'Pequeno', weight: 0, behavior: '', age: 0, notes: '', birthdate_unknown: false }] }));
    const handleRemovePet = (index: number) => setFormData(prev => ({ ...prev, pets: prev.pets.filter((_, i) => i !== index) }));
    const handleSubmit = (e: React.FormEvent) => { 
        e.preventDefault(); 
        const phoneDigits = String(formData.phone || '').replace(/\D/g, '');
        if (formData.phone && phoneDigits.length > 0 && phoneDigits.length < 10) {
            showToast('O telefone deve ter pelo menos 10 dígitos.', 'info');
            return;
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (formData.email && !emailRegex.test(formData.email)) {
            showToast('Por favor, insira um e-mail válido.', 'info');
            return;
        }

        saveClient(client ? { ...formData, id: client.id } : formData); 
        onClose(); 
    };

    const TabButton: React.FC<{ isActive: boolean; onClick: () => void; children: React.ReactNode }> = ({ isActive, onClick, children }) => (
        <button type="button" onClick={onClick} className={`px-4 py-2 text-sm font-semibold rounded-t-lg border-b-2 transition-colors ${isActive ? 'border-red-500 text-white' : 'border-transparent text-gray-400 hover:border-gray-500 hover:text-gray-200'}`}>
            {children}
        </button>
    );
    
    // ... (render form remains the same)
    return (<><Modal isOpen={isOpen} onClose={onClose} title={client ? 'Editar Cliente' : 'Novo Cliente'}>
        <form onSubmit={handleSubmit}>
            <div className="border-b border-gray-700 mb-6">
                <nav className="-mb-px flex space-x-2 sm:space-x-4 overflow-x-auto no-scrollbar">
                    <TabButton isActive={activeTab === 'personal'} onClick={() => setActiveTab('personal')}>Dados Pessoais</TabButton>
                    <TabButton isActive={activeTab === 'address'} onClick={() => setActiveTab('address')}>Endereço</TabButton>
                    <TabButton isActive={activeTab === 'pets'} onClick={() => setActiveTab('pets')}>Pets</TabButton>
                    <TabButton isActive={activeTab === 'portal'} onClick={() => setActiveTab('portal')}>Portal</TabButton>
                </nav>
            </div>

            <div className="min-h-[400px]">
                <div className={`${activeTab === 'personal' ? 'block' : 'hidden'} space-y-4`}>
                    {formData.requested_plan_change && (
                        <div className="mb-4 p-3 bg-blue-900/40 border border-blue-500/50 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 animate-fade-in">
                            <div>
                                <p className="text-sm text-blue-200 font-semibold flex items-center gap-2">
                                    <InfoIcon className="w-4 h-4" />
                                    Solicitação de Mudança de Plano
                                </p>
                                <p className="text-xs text-blue-300 mt-1">
                                    Para: <strong className="text-white">{formData.requested_plan_change.requested_plan_name}</strong>
                                </p>
                                {formData.requested_plan_change.reason && <p className="text-xs text-gray-400 italic">"{formData.requested_plan_change.reason}"</p>}
                            </div>
                            <div className="flex gap-2">
                                <button type="button" onClick={handleRejectPlanRequest} className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-xs font-bold text-white rounded-md transition-colors">Ignorar</button>
                                <button type="button" onClick={handleApprovePlanRequest} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white rounded-md transition-colors">Aprovar</button>
                            </div>
                        </div>
                    )}
                    <div><label className="block text-sm font-medium text-gray-300 mb-1">Nome Completo</label><input type="text" name="name" value={formData.name ?? ''} onChange={handleChange} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/></div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Telefone</label><input type="tel" name="phone" value={formData.phone ?? ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" placeholder="(XX) XXXXX-XXXX" maxLength={15} /></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">E-mail</label><input type="email" name="email" value={formData.email ?? ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/></div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><div><label className="block text-sm font-medium text-gray-300 mb-1">Plano</label>
                <select name="plan_id" value={formData.plan_id ?? ''} onChange={handlePlanSelection} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">
                <option value="">Nenhum</option>
                {categoryOrder.map(categoryId => {
                    const category = categories.find(c => c.id === categoryId);
                    const categoryName = category ? category.name : "Geral";
                    const categoryPlans = plansByCategory[categoryId];
                    if (!categoryPlans || categoryPlans.length === 0) return null;

                    return (
                        <optgroup label={categoryName} key={categoryId}>
                            {categoryPlans.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </optgroup>
                    );
                })}
                </select>
                </div><div><label className="block text-sm font-medium text-gray-300 mb-1">Desconto (%)</label><input type="number" name="discount" value={formData.discount ?? ''} onChange={handleChange} min="0" max="100" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/></div></div><div><label className="block text-sm font-medium text-gray-300 mb-1">Status</label><select name="status" value={formData.status} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">{Object.values(ClientStatus).map(s => <option key={s} value={s}>{s}</option>)}</select></div>{formData.status === ClientStatus.TRAVELING && (<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 bg-blue-900/30 rounded-lg border border-blue-500/30"><div><label className="block text-sm font-medium text-blue-300 mb-1">Início da Viagem</label><input type="date" name="travel_start_date" value={formData.travel_start_date ? toLocalISOString(new Date(formData.travel_start_date)) : ''} onChange={e => setFormData(prev => ({...prev, travel_start_date: parseLocalDate(e.target.value)}))} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/></div><div><label className="block text-sm font-medium text-blue-300 mb-1">Fim da Viagem</label><input type="date" name="travel_end_date" value={formData.travel_end_date ? toLocalISOString(new Date(formData.travel_end_date)) : ''} onChange={e => setFormData(prev => ({...prev, travel_end_date: parseLocalDate(e.target.value)}))} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/></div></div>)}
                </div>

                <div className={`${activeTab === 'address' ? 'block' : 'hidden'} space-y-4`}>
                    <fieldset><legend className="sr-only">Endereço</legend><div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2"><label className="block text-sm font-medium text-gray-300 mb-1">Rua / Avenida</label><input type="text" name="address_street" value={formData.address_street || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" /></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Número</label><input type="text" name="address_number" value={formData.address_number || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" /></div>
                        <div className="sm:col-span-3"><label className="block text-sm font-medium text-gray-300 mb-1">Complemento</label><input type="text" name="address_complement" value={formData.address_complement || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" /></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Bairro</label><input type="text" name="address_neighborhood" value={formData.address_neighborhood || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" /></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Cidade</label><input type="text" name="address_city" value={formData.address_city || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" /></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">CEP</label><input type="text" name="address_zip_code" value={formData.address_zip_code || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" /></div>
                    </div></fieldset>
                </div>
                
                <div className={`${activeTab === 'pets' ? 'block' : 'hidden'} space-y-4`}>
                    <fieldset><legend className="sr-only">Pets</legend><div className="space-y-4">{formData.pets.map((pet, index) => (<div key={pet.id || index} className="p-3 bg-gray-700/50 rounded-lg space-y-3 relative"><button type="button" onClick={() => handleRemovePet(index)} className="absolute top-2 right-2 p-1 bg-red-500/50 rounded-full hover:bg-red-500 text-white"><CloseIcon className="w-4 h-4"/></button><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><div><label className="block text-xs font-medium text-gray-300 mb-1">Nome do Pet</label><input type="text" name="name" value={pet.name ?? ''} onChange={e => handlePetChange(index, e)} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm"/></div><div><label className="block text-xs font-medium text-gray-300 mb-1">Raça</label><BreedSelector value={pet.breed ?? ''} onChange={(breed) => handleBreedChange(index, breed)} /></div></div>
                    <div className="grid grid-cols-3 gap-3"><div><label className="block text-xs font-medium text-gray-300 mb-1">Porte</label><select name="size" value={pet.size} onChange={e => handlePetChange(index, e)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm"><option value="Pequeno">Pequeno</option><option value="Médio">Médio</option><option value="Grande">Grande</option></select></div><div><label className="block text-xs font-medium text-gray-300 mb-1">Peso (kg)</label><input type="number" name="weight" value={pet.weight ?? ''} onChange={e => handlePetChange(index, e)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm"/></div><div><label className="block text-xs font-medium text-gray-300 mb-1">Idade (anos)</label><input type="number" name="age" value={pet.age ?? ''} onChange={e => handlePetChange(index, e)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm"/></div></div>
                    <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Data de Aniversário</label>
                        <div className="flex items-center gap-3">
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
                        </div>
                    </div>
                    <div><label className="block text-xs font-medium text-gray-300 mb-1">Comportamento</label><textarea name="behavior" value={pet.behavior ?? ''} onChange={e => handlePetChange(index, e)} rows={2} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm"/></div></div>))}<button type="button" onClick={handleAddPet} className="w-full text-center py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm font-semibold mt-2">Adicionar Outro Pet</button></div></fieldset>
                </div>

                <div className={`${activeTab === 'portal' ? 'block' : 'hidden'} space-y-4`}>
                    <fieldset><legend className="sr-only">Acesso ao Portal</legend>
                        <div className="flex items-center justify-between bg-gray-700/50 p-3 rounded-lg"><span className="text-gray-200">Permitir que o cliente edite seus dados</span><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" name="portal_editing_enabled" checked={formData.portal_editing_enabled || false} onChange={handleChange} className="sr-only peer" /><div className="w-11 h-6 bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-red-500/50 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-500"></div></label></div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1 mt-4">Mensagem de Boas-Vindas Personalizada</label>
                            <textarea 
                                name="portal_welcome_message" 
                                value={formData.portal_welcome_message || ''} 
                                onChange={handleChange} 
                                rows={3} 
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"
                                placeholder="Deixe em branco para usar a mensagem padrão do sistema."
                            />
                        </div>
                    </fieldset>
                </div>
            </div>

            <div className="flex justify-end gap-4 pt-4 mt-4 border-t border-gray-700"><button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500">Cancelar</button><button type="submit" className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400">Salvar</button></div>
        </form>
    </Modal>
    {isConfirmModalOpen && (
    <Modal isOpen={isConfirmModalOpen} onClose={handleCancelPlanChange} title="Confirmar Alteração de Plano">
        <div className="space-y-6">
            <p className="text-gray-300">Por favor, confirme a alteração do plano para este cliente.</p>
            
            <div className="flex items-center gap-4">
                <div className="flex-1 bg-gray-700/50 p-4 rounded-lg">
                    <h4 className="font-semibold text-gray-400 mb-2">Plano Atual</h4>
                    {(() => {
                        const currentPlan = plans.find(p => p.id === formData.plan_id);
                        if (!currentPlan) return <p className="text-white font-semibold">Nenhum</p>;
                        return (
                            <div className="space-y-1 text-sm">
                                <p className="font-bold text-white text-base">{currentPlan.name}</p>
                                <p className="text-gray-200">R$ {currentPlan.price.toFixed(2)} / {currentPlan.frequency}</p>
                                <p className="text-gray-300">{currentPlan.sessions_per_frequency} sessões</p>
                            </div>
                        );
                    })()}
                </div>
                
                <div className="text-red-500 text-2xl font-bold">&rarr;</div>

                <div className="flex-1 bg-green-500/10 p-4 rounded-lg border border-green-500/30">
                     <h4 className="font-semibold text-green-300 mb-2">Novo Plano</h4>
                     {planToConfirm ? (
                         <div className="space-y-1 text-sm">
                            <p className="font-bold text-white text-base">{planToConfirm.name}</p>
                            <p className="text-gray-200">R$ {planToConfirm.price.toFixed(2)} / {planToConfirm.frequency}</p>
                            <p className="text-gray-300">{planToConfirm.sessions_per_frequency} sessões</p>
                         </div>
                     ) : (
                         <p className="font-bold text-white text-base">Nenhum (Remover plano)</p>
                     )}
                </div>
            </div>
            
            <div className="flex justify-end gap-4 pt-4 border-t border-gray-700">
                <button type="button" onClick={handleCancelPlanChange} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500">Cancelar</button>
                <button type="button" onClick={handleConfirmPlanChange} className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400">Confirmar</button>
            </div>
        </div>
    </Modal>
)}
    </>);
};

const GroupFormModal: React.FC<{ isOpen: boolean; onClose: () => void; group: Group | null }> = ({ isOpen, onClose, group }) => {
    // ... (unchanged)
    const { data: clients = [] } = useClients();
    const { mutate: saveGroup } = useSaveGroup();
    const [name, setName] = useState('');
    const [selectedClients, setSelectedClients] = useState<string[]>([]);
    React.useEffect(() => { if (group) { setName(group.name); setSelectedClients(group.client_ids); } else { setName(''); setSelectedClients([]); } }, [group, isOpen]);
    const handleClientToggle = (clientId: string) => { setSelectedClients(prev => prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]); };
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); saveGroup(group ? { id: group.id, name, client_ids: selectedClients } : { name, client_ids: selectedClients }); onClose(); };
    return (<Modal isOpen={isOpen} onClose={onClose} title={group ? 'Editar Grupo' : 'Novo Grupo'} maxWidth="max-w-md"><form onSubmit={handleSubmit} className="space-y-4"><div><label className="block text-sm font-medium text-gray-300 mb-1">Nome do Grupo</label><input type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/></div><div><label className="block text-sm font-medium text-gray-300 mb-1">Membros</label><div className="max-h-60 overflow-y-auto bg-gray-900 border border-gray-600 rounded-lg p-2 space-y-1">{clients.map(c => (<div key={c.id} className="flex items-center p-2 hover:bg-gray-700 rounded"><input type="checkbox" id={`client-${c.id}`} checked={selectedClients.includes(c.id)} onChange={() => handleClientToggle(c.id)} className="w-4 h-4 text-red-600 bg-gray-700 border-gray-500 rounded focus:ring-red-500"/><label htmlFor={`client-${c.id}`} className="ml-3 text-sm text-white">{c.name}</label></div>))}</div></div><div className="flex justify-end gap-4 pt-4"><button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500">Cancelar</button><button type="submit" className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400">Salvar</button></div></form></Modal>);
};

const GroupsManagerModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    // ... (unchanged)
    const { data: groups = [] } = useGroups();
    const { mutate: deleteGroup } = useDeleteGroup();
    const [isGroupFormOpen, setIsGroupFormOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
    const [groupToDelete, setGroupToDelete] = useState<Group | null>(null);

    const handleEditGroup = (group: Group) => {
        setSelectedGroup(group);
        setIsGroupFormOpen(true);
    };

    const handleNewGroup = () => {
        setSelectedGroup(null);
        setIsGroupFormOpen(true);
    };

    const handleConfirmDeleteGroup = () => {
        if (groupToDelete) {
            deleteGroup(groupToDelete.id);
            setGroupToDelete(null);
        }
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title={`Gerenciar Grupos (${groups.length})`} maxWidth="max-w-xl">
                <div className="space-y-4">
                    <div className="flex justify-end">
                        <button onClick={handleNewGroup} className="flex items-center gap-2 bg-red-500 text-black font-bold py-2 px-4 rounded-lg hover:bg-red-400 transition-colors">
                            <PlusIcon className="w-5 h-5" />
                            <span>Novo Grupo</span>
                        </button>
                    </div>

                    <div className="bg-gray-900/50 rounded-xl p-4 max-h-[60vh] overflow-y-auto no-scrollbar">
                        {groups.length > 0 ? (
                            <ul className="space-y-3">
                                {groups.map(group => (
                                    <li key={group.id} className="bg-gray-800 p-4 rounded-lg flex justify-between items-center gap-4 hover:bg-gray-700/50 transition-colors">
                                        <div>
                                            <h4 className="font-semibold text-white">{group.name}</h4>
                                            <p className="text-sm text-gray-400">{group.client_ids.length} membros</p>
                                        </div>
                                        <div className="flex-shrink-0 flex items-center gap-2">
                                            <button onClick={() => handleEditGroup(group)} className="p-2 text-gray-300 bg-gray-700 rounded-lg hover:bg-gray-600 hover:text-white" title="Editar Grupo">
                                                <EditIcon className="w-5 h-5" />
                                            </button>
                                            <button onClick={() => setGroupToDelete(group)} className="p-2 text-gray-300 bg-gray-700 rounded-lg hover:bg-red-500/50 hover:text-red-400" title="Excluir Grupo">
                                                <DeleteIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="text-center py-12 h-full flex flex-col justify-center items-center">
                                <GroupIconComponent className="w-12 h-12 text-gray-600 mb-4" />
                                <p className="text-gray-400 mt-2">Nenhum grupo criado.</p>
                                <p className="text-sm text-gray-500">Crie grupos para agendar sessões com múltiplos clientes.</p>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end pt-4">
                        <button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500">
                            Fechar
                        </button>
                    </div>
                </div>
            </Modal>
            <GroupFormModal isOpen={isGroupFormOpen} onClose={() => setIsGroupFormOpen(false)} group={selectedGroup} />
            <ConfirmationModal isOpen={!!groupToDelete} onClose={() => setGroupToDelete(null)} onConfirm={handleConfirmDeleteGroup} title="Confirmar Exclusão de Grupo">
                <p>Tem certeza que deseja excluir o grupo <strong>{groupToDelete?.name}</strong>? Agendamentos futuros associados a este grupo podem ser afetados. Esta ação não pode ser desfeita.</p>
            </ConfirmationModal>
        </>
    );
};


const ClientManager: React.FC = () => {
    const { data: clients = [] } = useClients();
    const { data: plans = [] } = usePlans();
    const { data: appointments = [] } = useAppointments();
    const { data: categories = [] } = usePlanCategories();
    const { mutate: deleteClient } = useDeleteClient();
    const { pendingAction, setPendingAction } = useUiStore();
    const showToast = useUiStore(state => state.showToast);

    const [isClientModalOpen, setIsClientModalOpen] = useState(false);
    const [isGroupsManagerOpen, setIsGroupsManagerOpen] = useState(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [selectedClient, setSelectedClient] = useState<Client | null>(null);
    const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
    const [reportData, setReportData] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<ClientStatus | 'all'>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [isClientDetailsOpen, setIsClientDetailsOpen] = useState(false);
    const [clientForDetails, setClientForDetails] = useState<Client | null>(null);
    
    const [targetTab, setTargetTab] = useState<'personal' | 'address' | 'pets' | 'portal'>('personal');
    const [portalAccessClient, setPortalAccessClient] = useState<Client | null>(null);

    const ITEMS_PER_PAGE = 10;

    // Effect to handle actions coming from notifications (e.g., opening a client for editing/approval)
    useEffect(() => {
        if (pendingAction?.type === 'OPEN_CLIENT' && clients.length > 0) {
            const client = clients.find(c => c.id === pendingAction.clientId);
            if (client) {
                setTargetTab(pendingAction.tab || 'personal');
                handleEditClient(client);
            }
            setPendingAction(null); // Clear action
        }
    }, [pendingAction, clients]);
    
    const clientsWithNextAppointment = useMemo(() => {
        const now = new Date();
        return clients.map(client => {
            const nextApp = appointments
                .filter(app => app.client_id === client.id && app.status === 'Pendente' && new Date(app.date) >= now)
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];
            return { ...client, nextAppointment: nextApp };
        });
    }, [clients, appointments]);
    
    const filteredClients = useMemo(() => {
        return clientsWithNextAppointment
            .filter(client => {
                const searchMatch = client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                   client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                   client.pets.some(pet => pet.name.toLowerCase().includes(searchTerm.toLowerCase()));
                const statusMatch = statusFilter === 'all' || client.status === statusFilter;
                return searchMatch && statusMatch;
            });
    }, [clientsWithNextAppointment, searchTerm, statusFilter]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    const pageCount = Math.ceil(filteredClients.length / ITEMS_PER_PAGE);
    const paginatedClients = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredClients.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredClients, currentPage]);

    const handleNextPage = () => setCurrentPage(prev => Math.min(prev + 1, pageCount));
    const handlePrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));
    
    const handleEditClient = (client: Client) => { setSelectedClient(client); setIsClientModalOpen(true); };
    const handleConfirmDeleteClient = () => {
        if (clientToDelete) {
            deleteClient(clientToDelete.id);
            setClientToDelete(null);
        }
    };
    
    const generateClientReport = () => {
        const today = new Date();
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);

        const data = clients.map(c => {
            const plan = plans.find(p => p.id === c.plan_id);
            const completedAppointments = appointments.filter(a => a.client_id === c.id && a.status === AppointmentStatus.COMPLETED).length;
            const upcomingAppointments = appointments.filter(a => a.client_id === c.id && a.status === AppointmentStatus.PENDING).length;
            
            // Calculate Monthly Closing for Report
            const completedThisMonth = appointments.filter(app => 
                app.client_id === c.id &&
                app.status === AppointmentStatus.COMPLETED && 
                new Date(app.date) >= startOfMonth && 
                new Date(app.date) <= endOfMonth
            ).length;

            let estimatedRevenue = 0;
            if (plan) {
                const isWeekly = plan.frequency === PlanFrequency.WEEKLY;
                const multiplier = isWeekly ? 4 : 1;
                const limit = plan.sessions_per_frequency * multiplier;
                const baseCost = plan.price * multiplier;
                let extraCost = 0;

                if (completedThisMonth > limit) {
                    let unitPrice = plan.price_per_session;
                    if (!unitPrice || unitPrice <= 0) unitPrice = plan.price / plan.sessions_per_frequency;
                    extraCost = (completedThisMonth - limit) * unitPrice;
                }
                const discountMultiplier = (1 - (c.discount || 0) / 100);
                estimatedRevenue = (baseCost + extraCost) * discountMultiplier;
            }

            return {
                id: c.id, name: c.name, status: c.status, plan: plan?.name || 'N/A',
                pets: c.pets.length, completed: completedAppointments, upcoming: upcomingAppointments,
                since: new Date(c.created_at).toLocaleDateString(),
                estimatedRevenue: estimatedRevenue.toFixed(2)
            };
        });
        setReportData(data);
        setIsReportModalOpen(true);
    };

    const handleGoToPortal = (clientId: string) => {
        window.location.hash = `portal/${clientId}`;
    };

    const handleOpenClientDetails = (client: Client) => {
        setClientForDetails(client);
        setIsClientDetailsOpen(true);
    };

    return (
        <div className="space-y-6 animate-fade-in h-full flex flex-col">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Gestão de Clientes</h2>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                    <button onClick={() => { setSelectedClient(null); setTargetTab('personal'); setIsClientModalOpen(true); }} className="bg-red-500 text-black font-bold py-2 px-4 rounded-lg hover:bg-red-400 transition-colors flex-1 md:flex-initial text-center justify-center">Novo Cliente</button>
                    <button onClick={() => setIsGroupsManagerOpen(true)} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-500 transition-colors flex-1 md:flex-initial text-center justify-center">Gerenciar Grupos</button>
                    <button onClick={generateClientReport} className="bg-gray-600 text-white font-bold p-2 rounded-lg hover:bg-gray-500 transition-colors md:flex-initial"><ReportsIcon className="w-5 h-5 mx-auto"/></button>
                </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
                <input type="text" placeholder="Buscar por cliente ou pet..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="flex-grow bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"/>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as ClientStatus | 'all')} className="bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition">
                    <option value="all">Todos os Status</option>{Object.values(ClientStatus).map(s => <option key={s} value={s}>{s}</option>)}</select>
            </div>

            <div className="flex flex-col flex-1 overflow-hidden">
                <h3 className="text-xl font-semibold mb-4">Clientes ({filteredClients.length})</h3>
                <div className="bg-gray-800 border border-gray-700 rounded-xl flex-1 flex flex-col overflow-hidden">
                   <div className="flex-1 overflow-auto no-scrollbar">
                     {paginatedClients.length > 0 ? (
                       <table className="w-full text-sm">
                         <thead className="sticky top-0 bg-gray-800 z-10">
                           <tr>
                             <th className="p-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Cliente</th>
                             <th className="p-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider hidden sm:table-cell">Pets</th>
                             <th className="p-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">Plano</th>
                             <th className="p-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider hidden lg:table-cell">Próx. Agendamento</th>
                             <th className="p-4 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                             <th className="p-4 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Ações</th>
                           </tr>
                         </thead>
                         <tbody className="divide-y divide-gray-700/50">
                           {paginatedClients.map(client => {
                             const plan = plans.find(p => p.id === client.plan_id);
                             const nextAppointmentDate = client.nextAppointment ? new Date(client.nextAppointment.date) : null;
                             
                             return (
                               <tr key={client.id} className="hover:bg-gray-900/50 transition-colors group align-middle">
                                 <td className="p-4 whitespace-nowrap">
                                   <button onClick={() => handleOpenClientDetails(client)} className="font-semibold text-white hover:underline hover:text-red-400 text-left block">
                                       {client.name}
                                   </button>
                                   <div className="text-gray-400">{client.email}</div>
                                 </td>
                                 <td className="p-4 text-gray-300 hidden sm:table-cell">{client.pets.map(p => p.name).join(', ') || 'N/A'}</td>
                                 <td className="p-4 text-gray-300 hidden md:table-cell">{plan?.name || 'Sem Plano'}</td>
                                 <td className="p-4 whitespace-nowrap hidden lg:table-cell">
                                    {nextAppointmentDate 
                                        ? <span className="text-white font-medium">{nextAppointmentDate.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric'})}</span>
                                        : <span className="text-gray-500">Nenhum</span>}
                                 </td>
                                 <td className="p-4 text-center">
                                   <span className={`px-2 py-1 text-xs font-bold rounded-full ${getStatusBadge(client.status)}`}>{client.status}</span>
                                 </td>
                                 <td className="p-4 whitespace-nowrap text-right">
                                   <div className="flex justify-end items-center gap-1 md:gap-2">
                                     <button onClick={() => setPortalAccessClient(client)} title="Enviar acesso ao portal" className="p-2 text-gray-300 bg-gray-700 rounded-lg hover:bg-gray-600 hover:text-white"><LinkIcon className="w-5 h-5"/></button>
                                     <button onClick={() => handleGoToPortal(client.id)} title="Acessar portal do cliente" className="p-2 text-gray-300 bg-gray-700 rounded-lg hover:bg-gray-600 hover:text-white"><EyeIcon className="w-5 h-5"/></button>
                                     <button onClick={() => {setTargetTab('personal'); handleEditClient(client);}} title="Editar cliente" className="p-2 text-gray-300 bg-gray-700 rounded-lg hover:bg-gray-600 hover:text-white"><EditIcon className="w-5 h-5"/></button>
                                     <button onClick={() => setClientToDelete(client)} title="Excluir cliente" className="p-2 text-gray-300 bg-gray-700 rounded-lg hover:bg-red-500/50 hover:text-red-400"><DeleteIcon className="w-5 h-5"/></button>
                                   </div>
                                 </td>
                               </tr>
                             );
                           })}
                         </tbody>
                       </table>
                     ) : (
                       <div className="text-center py-12 h-full flex flex-col justify-center items-center">
                         <p className="text-gray-400 mt-2">Nenhum cliente encontrado. Tente ajustar seus filtros.</p>
                       </div>
                     )}
                   </div>
                </div>
                {pageCount > 1 && (
                    <div className="flex justify-center items-center gap-4 text-white p-4">
                        <button onClick={handlePrevPage} disabled={currentPage === 1} className="p-2 rounded-lg bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><ChevronLeftIcon className="w-5 h-5" /></button>
                        <span className="font-semibold text-sm">Página {currentPage} de {pageCount}</span>
                        <button onClick={handleNextPage} disabled={currentPage === pageCount} className="p-2 rounded-lg bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><ChevronRightIcon className="w-5 h-5" /></button>
                    </div>
                )}
            </div>

            <ClientFormModal isOpen={isClientModalOpen} onClose={() => setIsClientModalOpen(false)} client={selectedClient} categories={categories} initialTab={targetTab} />
            <GroupsManagerModal isOpen={isGroupsManagerOpen} onClose={() => setIsGroupsManagerOpen(false)} />
            
            <ConfirmationModal isOpen={!!clientToDelete} onClose={() => setClientToDelete(null)} onConfirm={handleConfirmDeleteClient} title="Confirmar Exclusão de Cliente">
                <p>Tem certeza que deseja excluir <strong>{clientToDelete?.name}</strong>? Todos os agendamentos e pets associados a este cliente serão permanentemente removidos. Esta ação não pode ser desfeita.</p>
            </ConfirmationModal>
            
            <ReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} title="Relatório de Clientes" reportId="client-report">
                <div className="overflow-x-auto print-text-black">
                    <table className="w-full text-left">
                        <thead className="border-b border-gray-600 print-border-gray"><tr className="text-sm text-gray-300 print-text-black">
                            <th className="p-2">Nome</th><th className="p-2">Status</th><th className="p-2">Plano</th>
                            <th className="p-2">Pets</th><th className="p-2">Concluídos</th>
                            <th className="p-2">Fatura (Est.)</th>
                            <th className="p-2">Cliente Desde</th><th className="p-2 no-print">Portal</th></tr>
                        </thead>
                        <tbody>{reportData.map(c => (<tr key={c.id} className="border-b border-gray-700 print-border-gray">
                            <td className="p-2 font-semibold print-text-black">{c.name}</td>
                            <td className="p-2 print-text-black"><span className={`px-2 py-0.5 text-xs rounded-full ${getStatusBadge(c.status)}`}>{c.status}</span></td>
                            <td className="p-2 print-text-black">{c.plan}</td><td className="p-2 text-center print-text-black">{c.pets}</td>
                            <td className="p-2 text-center print-text-black">{c.completed}</td>
                            <td className="p-2 print-text-black font-semibold text-green-400">R$ {c.estimatedRevenue}</td>
                            <td className="p-2 print-text-black">{c.since}</td>
                            <td className="p-2 no-print"><button onClick={() => setPortalAccessClient(clients.find(cl => cl.id === c.id) || null)} className="text-red-400 hover:text-red-300"><LinkIcon className="w-4 h-4"/></button></td></tr>
                        ))}</tbody>
                    </table>
                </div>
            </ReportModal>

            <ClientDetailsModal 
                isOpen={isClientDetailsOpen} 
                onClose={() => setIsClientDetailsOpen(false)} 
                client={clientForDetails}
                plan={plans.find(p => p.id === clientForDetails?.plan_id) || null}
                appointments={appointments}
            />
            
            <PortalAccessModal 
                isOpen={!!portalAccessClient} 
                onClose={() => setPortalAccessClient(null)} 
                client={portalAccessClient} 
            />
        </div>
    );
};
export default ClientManager;