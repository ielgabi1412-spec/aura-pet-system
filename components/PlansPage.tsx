import React, { useState, useEffect, useMemo } from 'react';
import { Plan, PlanCategory, PlanFrequency, UserRole } from '../types';
import { PlusIcon, EditIcon, DeleteIcon, PlanIcon, FoldersIcon, CopyIcon, EyeIcon, EyeOffIcon } from './icons';
import { usePlans, useSavePlan, useDeletePlan, useAuthStore, usePlanCategories, useSavePlanCategory, useDeletePlanCategory, useUiStore } from '../hooks';
import { Modal } from './ui/Modal';
import { CategoryFolder } from './ui/CategoryFolder';

const CategoryManagerModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const { data: categories = [] } = usePlanCategories();
    const { mutate: saveCategory } = useSavePlanCategory();
    const { mutate: deleteCategory } = useDeletePlanCategory();

    const [newCategoryName, setNewCategoryName] = useState('');
    const [editingCategory, setEditingCategory] = useState<PlanCategory | null>(null);

    const handleSaveNewCategory = (e: React.FormEvent) => {
        e.preventDefault();
        if (newCategoryName.trim()) {
            saveCategory({ name: newCategoryName.trim() });
            setNewCategoryName('');
        }
    };

    const handleUpdateCategory = () => {
        if (editingCategory && editingCategory.name.trim()) {
            saveCategory(editingCategory);
            setEditingCategory(null);
        }
    };

    const handleDeleteCategory = (categoryId: string) => {
        if (window.confirm('Tem certeza? Os planos nesta categoria serão movidos para "Geral".')) {
            deleteCategory(categoryId);
        }
    };
    
    useEffect(() => {
        if (!isOpen) {
            setEditingCategory(null);
            setNewCategoryName('');
        }
    }, [isOpen]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Gerenciar Categorias" maxWidth="max-w-md">
            <div className="space-y-4">
                <form onSubmit={handleSaveNewCategory} className="flex gap-2">
                    <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="Nome da nova categoria"
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"
                    />
                    <button type="submit" className="bg-red-500 text-black font-bold p-2 rounded-lg hover:bg-red-400">
                        <PlusIcon />
                    </button>
                </form>

                <div className="max-h-60 overflow-y-auto space-y-2 p-1 no-scrollbar">
                    {categories.map(cat => (
                        <div key={cat.id} className="flex items-center justify-between bg-gray-700/50 p-2 rounded-lg">
                            {editingCategory?.id === cat.id ? (
                                <input
                                    type="text"
                                    value={editingCategory.name}
                                    onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                                    className="bg-gray-900 border border-gray-600 rounded-lg px-2 py-1 text-sm flex-grow"
                                    autoFocus
                                    onBlur={handleUpdateCategory}
                                    onKeyDown={(e) => e.key === 'Enter' && handleUpdateCategory()}
                                />
                            ) : (
                                <span className="font-medium text-white px-2">{cat.name}</span>
                            )}
                            <div className="flex gap-1">
                                <button onClick={() => setEditingCategory(cat)} className="p-1.5 text-gray-300 rounded-md hover:bg-gray-600 hover:text-white">
                                    <EditIcon className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDeleteCategory(cat.id)} className="p-1.5 text-gray-300 rounded-md hover:bg-gray-600 hover:text-red-400">
                                    <DeleteIcon className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
                 <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">Fechar</button>
                </div>
            </div>
        </Modal>
    );
};


interface PlanFormModalProps { isOpen: boolean; onClose: () => void; plan: Plan | null; }
const PlanFormModal: React.FC<PlanFormModalProps> = ({ isOpen, onClose, plan }) => {
    const { mutate: savePlan } = useSavePlan();
    const { mutate: deletePlan } = useDeletePlan();
    const { currentUser } = useAuthStore();
    const { data: categories = [] } = usePlanCategories();
    const isWalkerOrTrainer = currentUser?.role === UserRole.PASSEADOR || currentUser?.role === UserRole.ADESTRADOR;
    const term = isWalkerOrTrainer ? 'Passeio' : 'Sessão';
    const termPlural = isWalkerOrTrainer ? 'Passeios' : 'Sessões';
    
    const initialFormData = {
        name: '',
        price: 0,
        frequency: PlanFrequency.MONTHLY,
        sessions_per_frequency: 8,
        notes: '',
        session_duration: 60,
        price_per_session: 0,
        category_id: null as string | null,
        visible_in_portal: true,
    };

    const [formData, setFormData] = useState(initialFormData);
    const [operation, setOperation] = useState<'create' | 'edit'>('create');

    useEffect(() => {
        const totalPrice = (formData.price_per_session || 0) * (formData.sessions_per_frequency || 0);
        setFormData(prev => ({ ...prev, price: totalPrice }));
    }, [formData.price_per_session, formData.sessions_per_frequency]);

    useEffect(() => {
        if (isOpen) {
            if (plan) {
                setFormData({
                    name: plan.name,
                    price: plan.price || 0,
                    frequency: plan.frequency || PlanFrequency.MONTHLY,
                    sessions_per_frequency: plan.sessions_per_frequency || 1,
                    notes: plan.notes || '',
                    session_duration: plan.session_duration || 60,
                    price_per_session: plan.price_per_session || 0,
                    category_id: plan.category_id || null,
                    visible_in_portal: plan.visible_in_portal !== undefined ? plan.visible_in_portal : true,
                });
                setOperation('edit');
            } else {
                setFormData(initialFormData);
                setOperation('create');
            }
        }
    }, [plan, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const numericFields = ['price', 'sessions_per_frequency', 'session_duration', 'price_per_session'];
        
        if (name === 'category_id' && value === '') {
            setFormData(prev => ({ ...prev, category_id: null }));
            return;
        }

        if (name === 'visible_in_portal') {
             const { checked } = e.target as HTMLInputElement;
             setFormData(prev => ({ ...prev, [name]: checked }));
             return;
        }

        setFormData(prev => ({
            ...prev,
            [name]: numericFields.includes(name) ? parseFloat(value) || 0 : value
        }));
    };

    const handleCopy = () => {
        setOperation('create');
        setFormData(prev => ({ ...prev, name: `${prev.name} (Cópia)`}));
    };

    const handleDelete = () => {
        if (plan && window.confirm("Tem certeza que deseja remover este plano?")) {
            deletePlan(plan.id);
            onClose();
        }
    };
    
    const handleSubmit = (e: React.FormEvent) => { 
        e.preventDefault(); 
        const payload = { ...formData };
        savePlan({ 
            id: operation === 'edit' ? plan?.id : undefined, 
            ...payload, 
            pricing_model: undefined, 
            session_durations: undefined 
        } as any);
        onClose();
    }
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={operation === 'edit' ? 'Editar Plano' : 'Novo Plano'}>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Nome do Plano</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} required className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"/>
                </div>
                
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Categoria</label>
                    <select name="category_id" value={formData.category_id || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">
                        <option value="">Geral</option>
                        {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                    </select>
                </div>

                <div className="space-y-4 p-4 border border-gray-700 rounded-lg">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Duração do {term} (min)</label>
                            <input type="number" name="session_duration" value={formData.session_duration} onChange={handleChange} required min="1" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Preço por {term} (R$)</label>
                            <input type="number" name="price_per_session" value={formData.price_per_session} onChange={handleChange} required min="0" step="0.01" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Frequência</label>
                            <select name="frequency" value={formData.frequency} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">
                                {Object.values(PlanFrequency).map(f => <option key={f} value={f}>{f}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Nº de {termPlural}</label>
                            <input type="number" name="sessions_per_frequency" value={formData.sessions_per_frequency} onChange={handleChange} required min="1" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"/>
                        </div>
                    </div>
                </div>

                <div className="bg-gray-900/50 p-4 rounded-lg text-center">
                    <p className="text-sm text-gray-400">Valor Total do Pacote</p>
                    <p className="text-3xl font-bold text-red-500">
                        R$ {formData.price.toFixed(2)}
                    </p>
                </div>
                
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Descrição / Observações</label>
                    <textarea name="notes" value={formData.notes} onChange={handleChange} rows={3} placeholder="Ex: Ideal para cães de porte grande com muita energia..." className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"></textarea>
                </div>

                <div className="flex items-center gap-3 bg-gray-700/50 p-3 rounded-lg cursor-pointer" onClick={() => setFormData(prev => ({...prev, visible_in_portal: !prev.visible_in_portal}))}>
                    <div className={`w-5 h-5 rounded flex items-center justify-center border ${formData.visible_in_portal ? 'bg-red-500 border-red-500' : 'bg-gray-800 border-gray-500'}`}>
                        {formData.visible_in_portal && <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>}
                    </div>
                    <label className="flex-1 cursor-pointer text-sm font-medium text-gray-200 select-none">
                        Mostrar no Portal do Cliente
                    </label>
                </div>

                <div className="flex justify-between items-center pt-4">
                    <div>
                         {operation === 'edit' && (
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleCopy}
                                    title="Copiar para criar um novo"
                                    className="flex items-center gap-2 bg-transparent text-gray-300 font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors"
                                >
                                    <CopyIcon className="w-5 h-5"/>
                                    Copiar
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDelete}
                                    className="bg-transparent text-red-500 font-bold py-2 px-4 rounded-lg hover:bg-red-500/10 transition-colors"
                                >
                                    Excluir
                                </button>
                            </div>
                         )}
                    </div>
                    <div className="flex gap-4">
                        <button type="button" onClick={onClose} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">Cancelar</button>
                        <button type="submit" className="bg-red-500 text-black font-bold py-2 px-6 rounded-lg hover:bg-red-400 transition-colors">Salvar</button>
                    </div>
                </div>
            </form>
        </Modal>
    );
}

const PlansPage: React.FC = () => {
    const { data: plans = [], isLoading } = usePlans();
    const { data: categories = [] } = usePlanCategories();
    const { mutate: deletePlan } = useDeletePlan();
    const { mutate: savePlan } = useSavePlan();
    const { showToast } = useUiStore();
    const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
    const { currentUser } = useAuthStore();
    const isWalkerOrTrainer = currentUser?.role === UserRole.PASSEADOR || currentUser?.role === UserRole.ADESTRADOR;
    const term = isWalkerOrTrainer ? 'Passeio' : 'Sessão';
    const termPlural = isWalkerOrTrainer ? 'Passeios' : 'Sessões';

    const plansByCategory = useMemo(() => {
        const grouped: { [key: string]: Plan[] } = { 'geral': [] };
        
        categories.forEach(cat => {
            grouped[cat.id] = [];
        });

        plans.forEach(plan => {
            if (plan.category_id && grouped[plan.category_id]) {
                grouped[plan.category_id].push(plan);
            } else {
                grouped['geral'].push(plan);
            }
        });
        return grouped;
    }, [plans, categories]);

    const categoryOrder = useMemo(() => {
        const orderedCategoryIds = categories.sort((a, b) => a.name.localeCompare(b.name)).map(c => c.id);
        const allCategoryIds = new Set(orderedCategoryIds);
        
        if (plansByCategory['geral']?.length > 0) {
            allCategoryIds.add('geral');
        }
        
        plans.forEach(p => {
            if(p.category_id && !allCategoryIds.has(p.category_id)) {
                allCategoryIds.add(p.category_id);
            }
        });

        const finalOrder = [...orderedCategoryIds];
        if (allCategoryIds.has('geral')) {
            finalOrder.push('geral');
        }
        
        return finalOrder.filter(id => plansByCategory[id]?.length > 0);

    }, [categories, plans, plansByCategory]);

    const handleDeletePlan = (planId: string) => {
        if(window.confirm("Tem certeza que deseja remover este plano?")) {
            deletePlan(planId);
        }
    }

    const handleToggleCategoryVisibility = (categoryId: string) => {
        const plansInCat = plansByCategory[categoryId];
        const hasVisible = plansInCat.some(p => p.visible_in_portal !== false);
        const newState = !hasVisible;

        plansInCat.forEach(plan => {
            if ((plan.visible_in_portal !== false) !== newState) {
                 savePlan({ ...plan, visible_in_portal: newState, pricing_model: undefined, session_durations: undefined } as any);
            }
        });
        
        showToast(newState ? 'Planos da categoria visíveis no portal.' : 'Planos da categoria ocultos no portal.', 'info');
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
                    <PlanIcon className="w-8 h-8 text-red-500"/> 
                    Planos de Serviço
                </h2>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                    <button 
                        onClick={() => setIsCategoryModalOpen(true)}
                        className="flex items-center justify-center gap-2 bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-500 transition-colors flex-1 md:flex-initial"
                    >
                        <FoldersIcon className="w-5 h-5"/>
                        <span>Gerenciar Categorias</span>
                    </button>
                    <button 
                        onClick={() => { setSelectedPlan(null); setIsPlanModalOpen(true); }} 
                        className="flex items-center justify-center gap-2 bg-red-500 text-black font-bold py-2 px-4 rounded-lg hover:bg-red-400 transition-colors flex-1 md:flex-initial"
                    >
                        <PlusIcon className="w-5 h-5"/>
                        <span>Novo Plano</span>
                    </button>
                </div>
            </div>

            {isLoading ? <p>Carregando planos...</p> : plans.length > 0 ? (
                <div className="space-y-4">
                    {categoryOrder.map(categoryId => {
                        const categoryPlans = plansByCategory[categoryId];
                        const category = categories.find(c => c.id === categoryId);
                        const categoryName = category ? category.name : 'Geral';
                        
                        const isFolderVisible = categoryPlans.some(p => p.visible_in_portal !== false);

                        return (
                            <CategoryFolder
                                key={categoryId}
                                categoryName={categoryName}
                                planCount={categoryPlans.length}
                                onToggleVisibility={() => handleToggleCategoryVisibility(categoryId)}
                                isVisible={isFolderVisible}
                            >
                                {categoryPlans.map(plan => (
                                    <li key={plan.id} className={`flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-gray-900 rounded-lg gap-3 transition-opacity ${plan.visible_in_portal === false ? 'opacity-60' : ''}`}>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <p className="font-semibold text-white text-lg">{plan.name}</p>
                                                {plan.visible_in_portal === false && (
                                                    <span className="text-xs bg-gray-700 text-gray-400 px-2 py-0.5 rounded flex items-center gap-1">
                                                        <EyeOffIcon className="w-3 h-3"/> Oculto no Portal
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xl font-bold text-red-400">
                                                R$ {plan.price.toFixed(2)}
                                                <span className="text-base text-gray-400 font-normal"> / {plan.frequency}</span>
                                            </p>
                                            {(plan.price_per_session && plan.price_per_session > 0) ? (
                                                <p className="text-sm text-gray-300 mt-1">
                                                    ({plan.sessions_per_frequency} {termPlural.toLowerCase()} de {plan.session_duration || 'N/A'} min @ R$ {plan.price_per_session.toFixed(2)}/{term.toLowerCase()})
                                                </p>
                                            ) : (
                                                <p className="text-sm text-gray-300 mt-1">
                                                    ({plan.sessions_per_frequency} {termPlural.toLowerCase()})
                                                </p>
                                            )}
                                            {plan.notes && <p className="text-sm text-gray-400 mt-2">{plan.notes}</p>}
                                        </div>
                                        <div className="flex-shrink-0 flex items-center gap-2 self-end sm:self-center">
                                            <button onClick={() => { setSelectedPlan(plan); setIsPlanModalOpen(true); }} className="p-2 text-gray-300 bg-gray-700 rounded-lg hover:bg-gray-600 hover:text-white transition-colors">
                                                <EditIcon className="w-5 h-5"/>
                                            </button>
                                            <button onClick={() => handleDeletePlan(plan.id)} className="p-2 text-gray-300 bg-gray-700 rounded-lg hover:bg-red-500/50 hover:text-red-400 transition-colors">
                                                <DeleteIcon className="w-5 h-5"/>
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </CategoryFolder>
                        );
                    })}
                </div>
                ) : (
                    <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
                         <div className="text-center py-12">
                            <PlanIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold text-white">Nenhum plano cadastrado</h3>
                            <p className="text-gray-400 mt-2">Clique em "Novo Plano" para começar a adicionar seus serviços.</p>
                        </div>
                    </div>
                )}

            <PlanFormModal 
                isOpen={isPlanModalOpen} 
                onClose={() => setIsPlanModalOpen(false)} 
                plan={selectedPlan} 
            />
            <CategoryManagerModal isOpen={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} />
        </div>
    );
};

export default React.memo(PlansPage);