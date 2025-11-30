
import React, { useMemo, useState, useCallback } from 'react';
import { AppointmentStatus, ClientStatus, PlanFrequency, UserRole, Appointment, Plan, Client, Group } from '../types';
import { RevenueIcon, ClientsIcon, CalendarIcon, ReportsIcon, EyeIcon, EyeOffIcon, GroupIconComponent } from './icons';
import { useClients, useAppointments, usePlans, useGroups, useAuthStore } from '../hooks';
import { DashboardSkeleton } from './Skeletons';
import { BarChart2, TrendingUp, Minus } from 'lucide-react';
import { Modal } from './ui/Modal';

const getNiceMaxValue = (maxValue: number): number => {
    if (maxValue <= 0) return 100;
    const exponent = Math.floor(Math.log10(maxValue));
    const powerOf10 = Math.pow(10, exponent);
    const msd = maxValue / powerOf10;
    
    let niceMsd = 1;
    if (msd > 5) niceMsd = 10;
    else if (msd > 2) niceMsd = 5;
    else if (msd > 1) niceMsd = 2;
    
    return niceMsd * powerOf10;
};

const StatCard: React.FC<{ icon: React.ReactNode; title: string; value: string; detail: string; toggleVisibility?: React.ReactNode; }> = ({ icon, title, value, detail, toggleVisibility }) => (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6 flex items-center space-x-4 sm:space-x-6 hover:border-red-500 transition-colors duration-300">
        <div className="bg-gray-900 p-3 sm:p-4 rounded-full text-red-500">
            {icon}
        </div>
        <div>
            <p className="text-gray-400 text-sm">{title}</p>
            <div className="flex items-center gap-2">
                <p className="text-2xl sm:text-3xl font-bold text-white">{value}</p>
                {toggleVisibility}
            </div>
            <p className="text-gray-500 text-xs mt-1">{detail}</p>
        </div>
    </div>
);

const RevenueReportModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const { data: clients = [] } = useClients();
    const { data: appointments = [] } = useAppointments();
    const { data: plans = [] } = usePlans();
    const { data: groups = [] } = useGroups();
    
    const [timeRange, setTimeRange] = useState<'1m' | '3m' | '6m' | '1y'>('6m');
    const [chartType, setChartType] = useState<'line' | 'bar' | 'cumulative'>('line');
    const timeRanges = { '1m': 'Último Mês', '3m': 'Últimos 3 Meses', '6m': 'Últimos 6 Meses', '1y': 'Último Ano' };
    const chartTypes = { 'line': 'Linha', 'bar': 'Barras', 'cumulative': 'Acumulado' };

    const [tooltipData, setTooltipData] = useState<{ x: number, y: number, revenue: number, prevRevenue: number, cumulativeRevenue?: number, name: string } | null>(null);
    
    const plansMap = useMemo(() => new Map<string, Plan>(plans.map(p => [p.id, p])), [plans]);
    const clientsMap = useMemo(() => new Map<string, Client>(clients.map(c => [c.id, c])), [clients]);
    const groupsMap = useMemo(() => new Map<string, Group>(groups.map(g => [g.id, g])), [groups]);

    const calculateRevenueForPeriod = useCallback((startDate: Date, endDate: Date) => {
        let revenue = 0;
        const clientUsageMap = new Map<string, number>();
        
        // Determina se é uma visualização semanal ou mensal baseada na duração do intervalo
        const msPerDay = 1000 * 60 * 60 * 24;
        const durationDays = (endDate.getTime() - startDate.getTime()) / msPerDay;
        const isMonthlyView = durationDays > 20;

        // 1. Contabilizar uso (agendamentos concluídos)
        appointments.forEach(app => {
            const appDate = new Date(app.date);
            if (appDate < startDate || appDate > endDate) return;
            if (app.status !== AppointmentStatus.COMPLETED) return;

            if (app.client_id) {
                clientUsageMap.set(app.client_id, (clientUsageMap.get(app.client_id) || 0) + 1);
            } else if (app.group_id) {
                // Se for grupo, conta para todos os membros
                const group = groupsMap.get(app.group_id);
                if (group) {
                    group.client_ids.forEach(cid => {
                        clientUsageMap.set(cid, (clientUsageMap.get(cid) || 0) + 1);
                    });
                }
            }
        });

        // 2. Calcular Receita baseada em Planos + Excedentes
        clients.forEach(client => {
            // Se inativo, não cobra mensalidade, mas cobra avulsos se houver uso
            if (client.status === ClientStatus.INACTIVE && !clientUsageMap.has(client.id)) return;

            const plan = client.plan_id ? plansMap.get(client.plan_id) : null;
            const usageCount = clientUsageMap.get(client.id) || 0;
            const discountMultiplier = (1 - (client.discount || 0) / 100);

            // Cenário A: Sem Plano ou Plano Avulso (Cobra tudo por uso)
            if (!plan || plan.frequency === PlanFrequency.SINGLE) {
                let unitPrice = 50; // Preço base padrão se não houver info
                if (plan) {
                    unitPrice = plan.price; // Plano avulso tem preço cheio no 'price'
                } else {
                    // Tenta achar um preço genérico de avulso
                    const singlePlan = plans.find(p => p.frequency === PlanFrequency.SINGLE);
                    if (singlePlan) unitPrice = singlePlan.price;
                }
                
                revenue += (usageCount * unitPrice) * discountMultiplier;
                return;
            }

            // Cenário B: Plano Recorrente (Ativo)
            if (client.status === ClientStatus.ACTIVE) {
                let periodPlanValue = 0;
                let sessionLimit = 0;

                // Ajuste de escala (Mensal vs Semanal)
                if (isMonthlyView) {
                    // Visão Mensal: Semanal * 4, Mensal * 1
                    const multiplier = plan.frequency === PlanFrequency.WEEKLY ? 4 : 1;
                    periodPlanValue = plan.price * multiplier;
                    sessionLimit = plan.sessions_per_frequency * multiplier;
                } else {
                    // Visão Semanal: Semanal * 1, Mensal / 4
                    const divider = plan.frequency === PlanFrequency.MONTHLY ? 4 : 1;
                    periodPlanValue = plan.price / divider;
                    sessionLimit = Math.max(1, Math.round(plan.sessions_per_frequency / divider));
                }

                // Receita Base
                revenue += periodPlanValue * discountMultiplier;

                // Receita Excedente (Se usou mais do que o plano permite)
                if (usageCount > sessionLimit) {
                    const extraSessions = usageCount - sessionLimit;
                    let unitPrice = plan.price_per_session;
                    if (!unitPrice || unitPrice <= 0) {
                        // Se não tem preço por sessão definido, deriva do valor do plano
                        unitPrice = plan.price / plan.sessions_per_frequency;
                    }
                    revenue += (extraSessions * unitPrice) * discountMultiplier;
                }
            }
        });

        return Math.max(0, revenue);
    }, [clientsMap, plansMap, groupsMap, appointments, plans, clients]);

    const chartData = useMemo(() => {
        const data: { name: string; revenue: number; prevRevenue: number; }[] = [];
        const today = new Date();
        
        const getPeriod = (offset: number) => {
            if (timeRange === '1m') return { start: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29 - offset * 30), end: new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset * 30) };
            const numMonths = timeRange === '3m' ? 3 : timeRange === '6m' ? 6 : 12;
            return { start: new Date(today.getFullYear(), today.getMonth() - (numMonths - 1) - offset * numMonths, 1), end: new Date(today.getFullYear(), today.getMonth() + 1 - offset * numMonths, 0) };
        };

        const currentPeriod = getPeriod(0);
        const previousPeriod = getPeriod(1);

        if (timeRange === '1m') {
            for (let i = 0; i < 4; i++) {
                const endOfWeek = new Date(currentPeriod.end);
                endOfWeek.setDate(endOfWeek.getDate() - (i * 7));
                endOfWeek.setHours(23, 59, 59, 999);

                const startOfWeek = new Date(endOfWeek);
                startOfWeek.setDate(startOfWeek.getDate() - 6);
                startOfWeek.setHours(0, 0, 0, 0);

                const prevEndOfWeek = new Date(previousPeriod.end);
                prevEndOfWeek.setDate(prevEndOfWeek.getDate() - (i * 7));
                prevEndOfWeek.setHours(23, 59, 59, 999);
                
                const prevStartOfWeek = new Date(prevEndOfWeek);
                prevStartOfWeek.setDate(prevStartOfWeek.getDate() - 6);
                prevStartOfWeek.setHours(0, 0, 0, 0);
                
                data.unshift({
                    name: `Semana ${4 - i}`,
                    revenue: calculateRevenueForPeriod(startOfWeek, endOfWeek),
                    prevRevenue: calculateRevenueForPeriod(prevStartOfWeek, prevEndOfWeek),
                });
            }
        } else {
            const numMonths = timeRange === '3m' ? 3 : timeRange === '6m' ? 6 : 12;
            for (let i = numMonths - 1; i >= 0; i--) {
                const currentDate = new Date(today.getFullYear(), today.getMonth() - i, 1);
                const prevDate = new Date(today.getFullYear(), today.getMonth() - i - numMonths, 1);

                const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
                const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59);
                const prevStartOfMonth = new Date(prevDate.getFullYear(), prevDate.getMonth(), 1);
                const prevEndOfMonth = new Date(prevDate.getFullYear(), prevDate.getMonth() + 1, 0, 23, 59, 59);
                
                data.push({
                    name: currentDate.toLocaleString('pt-BR', { month: 'short' }).replace('.', '').slice(0, 3),
                    revenue: calculateRevenueForPeriod(startOfMonth, endOfMonth),
                    prevRevenue: calculateRevenueForPeriod(prevStartOfMonth, prevEndOfMonth),
                });
            }
        }
        return data;
    }, [timeRange, calculateRevenueForPeriod]);
    
    const cumulativeData = useMemo(() => {
        let total = 0;
        return chartData.map(d => {
            total += d.revenue;
            return { ...d, cumulativeRevenue: total };
        });
    }, [chartData]);

    const maxRevenueValue = useMemo(() => {
        if (chartType === 'cumulative') {
            return cumulativeData.length > 0 ? cumulativeData[cumulativeData.length - 1].cumulativeRevenue : 0;
        }
        return Math.max(...chartData.flatMap(d => [d.revenue, d.prevRevenue]));
    }, [chartData, cumulativeData, chartType]);

    const axisMax = useMemo(() => getNiceMaxValue(maxRevenueValue), [maxRevenueValue]);
    const yAxisLabels = useMemo(() => [axisMax, axisMax / 2, 0], [axisMax]);
    
    const svgRef = React.useRef<SVGSVGElement>(null);

    const generatePath = (dataKey: 'revenue' | 'prevRevenue' | 'cumulativeRevenue') => {
        const data = chartType === 'cumulative' ? cumulativeData : chartData;
        if (!svgRef.current || data.length < 2) return '';
        const { width, height } = svgRef.current.getBoundingClientRect();
        const padding = 20;
        const chartHeight = height - padding * 2;
        const chartWidth = width - padding;
        const step = chartWidth / (data.length - 1);
        return data.map((d, i) => {
            const x = step * i + padding/2;
            const y = chartHeight - ((d[dataKey] || 0) / axisMax) * chartHeight + padding;
            return `${i === 0 ? 'M' : 'L'} ${x},${y}`;
        }).join(' ');
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Análise de Receita (Realizada)" maxWidth="max-w-5xl">
            <div className="flex flex-col h-[65vh]">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-4">
                    <div className="flex flex-wrap justify-center items-center gap-2 p-1 bg-gray-900 rounded-lg">
                        {Object.entries(chartTypes).map(([key, value]) => (
                            <button key={key} onClick={() => setChartType(key as any)} className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${chartType === key ? 'bg-red-500 text-black' : 'bg-transparent text-white hover:bg-gray-700'}`}>{value}</button>
                        ))}
                    </div>
                    <div className="flex flex-wrap justify-center items-center gap-2 p-1 bg-gray-900 rounded-lg">
                        {Object.entries(timeRanges).map(([key, value]) => (
                            <button key={key} onClick={() => setTimeRange(key as any)} className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${timeRange === key ? 'bg-red-500 text-black' : 'bg-transparent text-white hover:bg-gray-700'}`}>{value}</button>
                        ))}
                    </div>
                </div>
                 {chartData.every(d => d.revenue === 0 && d.prevRevenue === 0) ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500"><BarChart2 className="w-16 h-16 mb-4" /><h4 className="font-semibold text-white text-lg">Sem dados de receita</h4><p className="text-sm">Nenhuma receita registrada neste período.</p></div>
                ) : chartData.length < 2 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500">
                        <BarChart2 className="w-16 h-16 mb-4" />
                        <h4 className="font-semibold text-white text-lg">Dados insuficientes</h4>
                        <p className="text-sm">São necessários pelo menos dois pontos de dados para exibir o gráfico.</p>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col relative">
                        <div className="flex-1 flex gap-2 sm:gap-4 h-full relative">
                            <div className="flex flex-col justify-between text-xs text-gray-500 h-full shrink-0 relative pb-6">{yAxisLabels.map((value) => (<span key={value} className="relative -top-2">R${value}</span>))}</div>
                            <div className="relative w-full h-full" onMouseLeave={() => setTooltipData(null)}>
                                <svg ref={svgRef} className="w-full h-full overflow-visible">
                                    <defs>
                                        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.3"/>
                                            <stop offset="100%" stopColor="#EF4444" stopOpacity="0"/>
                                        </linearGradient>
                                    </defs>
                                    {chartType === 'line' && (
                                        <g>
                                            <path d={`${generatePath('revenue')} L ${svgRef.current?.getBoundingClientRect().width || 0},${svgRef.current?.getBoundingClientRect().height || 0} L 0,${svgRef.current?.getBoundingClientRect().height || 0} Z`} fill="url(#revenueGradient)" />
                                            <path d={generatePath('revenue')} fill="none" stroke="#EF4444" strokeWidth="2" />
                                            <path d={generatePath('prevRevenue')} fill="none" stroke="#9CA3AF" strokeWidth="2" strokeDasharray="4 4" opacity="0.6"/>
                                            <g>
                                                {chartData.map((d, i) => {
                                                    if (!svgRef.current || chartData.length < 2) return null;
                                                    const { width, height } = svgRef.current.getBoundingClientRect(); const padding = 20; const chartHeight = height - padding * 2; const chartWidth = width - padding; const step = chartWidth / (chartData.length - 1); const x = step * i + padding/2; const y = chartHeight - (d.revenue / axisMax) * chartHeight + padding; if (d.revenue <= 0) return null;
                                                    return (<g key={`point-${i}`}><circle cx={x} cy={y} r="3" fill="#EF4444" stroke="#1F2937" strokeWidth="1.5" /><text x={x} y={y - 8} textAnchor="middle" fill="#F87171" fontSize="10px" fontWeight="bold">{d.revenue.toFixed(0)}</text></g>)
                                                })}
                                            </g>
                                        </g>
                                    )}
                                    {chartType === 'bar' && (
                                        <g>
                                            {chartData.map((d, i) => {
                                                if (!svgRef.current) return null;
                                                const { width, height } = svgRef.current.getBoundingClientRect();
                                                const padding = 20; const chartHeight = height - padding * 2; const chartWidth = width - padding;
                                                const groupWidth = chartWidth / chartData.length;
                                                const barWidth = Math.max(1, groupWidth * 0.35);
                                                const gap = 4;
                                                const groupCenter = (groupWidth * i) + (groupWidth / 2) + (padding / 2);
                                                const prevBarX = groupCenter - barWidth - (gap / 2);
                                                const revenueBarX = groupCenter + (gap / 2);
                                                
                                                const prevRevenueHeight = (d.prevRevenue / axisMax) * chartHeight;
                                                const revenueHeight = (d.revenue / axisMax) * chartHeight;
                                                
                                                return (
                                                    <g key={i}>
                                                        <rect x={prevBarX} y={chartHeight - prevRevenueHeight + padding} width={barWidth} height={prevRevenueHeight} fill="#6B7280" opacity="0.5" rx="2" />
                                                        {d.prevRevenue > 0 && <text x={prevBarX + barWidth / 2} y={chartHeight - prevRevenueHeight + padding - 4} textAnchor="middle" fill="#9CA3AF" fontSize="10px" fontWeight="bold">{d.prevRevenue.toFixed(0)}</text>}
                                                        <rect x={revenueBarX} y={chartHeight - revenueHeight + padding} width={barWidth} height={revenueHeight} fill="#EF4444" rx="2" />
                                                        {d.revenue > 0 && <text x={revenueBarX + barWidth / 2} y={chartHeight - revenueHeight + padding - 4} textAnchor="middle" fill="#F87171" fontSize="10px" fontWeight="bold">{d.revenue.toFixed(0)}</text>}
                                                    </g>
                                                )
                                            })}
                                        </g>
                                    )}
                                    {chartType === 'cumulative' && (
                                        <g>
                                            <path d={`${generatePath('cumulativeRevenue')} L ${svgRef.current?.getBoundingClientRect().width || 0},${svgRef.current?.getBoundingClientRect().height || 0} L 0,${svgRef.current?.getBoundingClientRect().height || 0} Z`} fill="url(#revenueGradient)" />
                                            <path d={generatePath('cumulativeRevenue')} fill="none" stroke="#EF4444" strokeWidth="2" />
                                            <g>
                                                {cumulativeData.map((d, i) => {
                                                    if (!svgRef.current || cumulativeData.length < 2) return null;
                                                    const { width, height } = svgRef.current.getBoundingClientRect(); const padding = 20; const chartHeight = height - padding * 2; const chartWidth = width - padding; const step = chartWidth / (cumulativeData.length - 1); const x = step * i + padding/2; const y = chartHeight - ((d.cumulativeRevenue || 0) / axisMax) * chartHeight + padding; if ((d.cumulativeRevenue || 0) <= 0) return null;
                                                    return (<g key={`cum-point-${i}`}><circle cx={x} cy={y} r="3" fill="#EF4444" stroke="#1F2937" strokeWidth="1.5" /><text x={x} y={y - 8} textAnchor="middle" fill="#F87171" fontSize="10px" fontWeight="bold">{d.cumulativeRevenue.toFixed(0)}</text></g>)
                                                })}
                                            </g>
                                        </g>
                                    )}

                                    {chartData.map((d, i) => {
                                        if (!svgRef.current || chartData.length < 2) return null;
                                        const { width, height } = svgRef.current.getBoundingClientRect(); const padding = 20; const chartHeight = height - padding * 2; const chartWidth = width - padding;
                                        const step = chartWidth / chartData.length;
                                        const x = step * i + step / 2 + padding / 2;
                                        const y = chartHeight - (d.revenue / axisMax) * chartHeight + padding;
                                        const cumulativeY = chartHeight - ((cumulativeData[i]?.cumulativeRevenue || 0) / axisMax) * chartHeight + padding;
                                        return <rect key={i} x={x - step/2} y="0" width={step} height="100%" fill="transparent" onMouseEnter={() => setTooltipData({ x, y: chartType === 'cumulative' ? cumulativeY : y, revenue: d.revenue, prevRevenue: d.prevRevenue, cumulativeRevenue: cumulativeData[i]?.cumulativeRevenue, name: d.name })}/>
                                    })}

                                    {tooltipData && <line x1={tooltipData.x} y1="0" x2={tooltipData.x} y2="100%" stroke="#4B5563" strokeWidth="1" />}
                                    {tooltipData && chartType !== 'bar' && <circle cx={tooltipData.x} cy={tooltipData.y} r="5" fill="#EF4444" />}
                                </svg>
                                <div className="absolute bottom-0 left-0 right-0 flex justify-around pl-10 pr-5 pb-1">
                                    {chartData.map((d, i) => <span key={i} className="text-xs text-gray-400 capitalize">{d.name}</span>)}
                                </div>
                                {tooltipData && (
                                  <div className="absolute bg-gray-900 border border-gray-700 p-3 rounded-lg text-xs shadow-lg pointer-events-none transition-transform" style={{ left: tooltipData.x, top: tooltipData.y - 40, transform: `translateX(-50%)` }}>
                                      <p className="font-bold text-white capitalize text-center mb-2">{tooltipData.name}</p>
                                      {chartType === 'cumulative' ? (
                                        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-500"></div><p>Acumulado: <span className="font-semibold text-white">R$ {tooltipData.cumulativeRevenue?.toFixed(2)}</span></p></div>
                                      ) : (
                                        <>
                                            <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-500"></div><p>Atual: <span className="font-semibold text-white">R$ {tooltipData.revenue.toFixed(2)}</span></p></div>
                                            <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-gray-500"></div><p>Anterior: <span className="font-semibold text-white">R$ {tooltipData.prevRevenue.toFixed(2)}</span></p></div>
                                        </>
                                      )}
                                  </div>
                                )}
                            </div>
                        </div>
                        <div className="flex justify-center items-center gap-4 text-xs mt-4">
                            {chartType === 'cumulative' ? (
                                <div className="flex items-center gap-2"><TrendingUp className="w-4 h-4 text-red-500"/><span>Receita Acumulada</span></div>
                            ) : (
                                <>
                                    <div className="flex items-center gap-2"><div className={`w-3 h-3 rounded-sm ${chartType === 'bar' ? 'bg-red-500' : ''}`}>{chartType==='line' && <Minus className="w-3 h-3 text-red-500" />}</div><span>Período Atual</span></div>
                                    <div className="flex items-center gap-2"><div className={`w-3 h-3 rounded-sm ${chartType === 'bar' ? 'bg-gray-500' : ''}`}>{chartType==='line' && <Minus className="w-3 h-3 text-gray-500" />}</div><span>Período Anterior</span></div>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
};


const Dashboard: React.FC = () => {
  const { data: clients = [], isLoading: isLoadingClients } = useClients();
  const { data: appointments = [], isLoading: isLoadingAppointments } = useAppointments();
  const { data: plans = [], isLoading: isLoadingPlans } = usePlans();
  const { data: groups = [] } = useGroups();
  const { currentUser } = useAuthStore();
  const isWalkerOrTrainer = currentUser?.role === UserRole.PASSEADOR || currentUser?.role === UserRole.ADESTRADOR;
  const term = isWalkerOrTrainer ? 'Passeio' : 'Sessão';
  
  const [isRevenueModalOpen, setIsRevenueModalOpen] = useState(false);
  const [isRevenueVisible, setIsRevenueVisible] = useState(true);
  
  const plansMap = useMemo(() => new Map<string, Plan>(plans.map(p => [p.id, p])), [plans]);
  const clientsMap = useMemo(() => new Map<string, Client>(clients.map(c => [c.id, c])), [clients]);
  const groupsMap = useMemo(() => new Map<string, Group>(groups.map(g => [g.id, g])), [groups]);

  const { totalRevenue, activeClients, upcomingAppointmentsCount } = useMemo(() => {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);
    
    let revenue = 0;
    const clientUsageMap = new Map<string, number>();

    // 1. Calcular uso por cliente (Agendamentos Concluídos no mês)
    appointments.forEach(app => {
        const appDate = new Date(app.date);
        if (appDate < startOfMonth || appDate > endOfMonth) return;
        
        if (app.status === AppointmentStatus.COMPLETED) {
            if (app.client_id) {
                clientUsageMap.set(app.client_id, (clientUsageMap.get(app.client_id) || 0) + 1);
            } else if (app.group_id) {
                const group = groupsMap.get(app.group_id);
                if (group) {
                    group.client_ids.forEach(cid => {
                        clientUsageMap.set(cid, (clientUsageMap.get(cid) || 0) + 1);
                    });
                }
            }
        }
    });

    // 2. Calcular Receita: Plano Base + Excedentes
    clients.forEach(client => {
        // Clientes inativos não pagam base, mas podem pagar avulsos se tiverem uso
        if (client.status === ClientStatus.INACTIVE && !clientUsageMap.has(client.id)) return;

        const plan = client.plan_id ? plansMap.get(client.plan_id) : null;
        const usageCount = clientUsageMap.get(client.id) || 0;
        const discountMultiplier = (1 - (client.discount || 0) / 100);

        // Cenário 1: Sem Plano ou Plano Avulso
        if (!plan || plan.frequency === PlanFrequency.SINGLE) {
            let unitPrice = 50;
            if (plan) unitPrice = plan.price;
            else {
                const singlePlan = plans.find(p => p.frequency === PlanFrequency.SINGLE);
                if (singlePlan) unitPrice = singlePlan.price;
            }
            revenue += (usageCount * unitPrice) * discountMultiplier;
            return;
        }

        // Cenário 2: Plano Recorrente Ativo
        if (client.status === ClientStatus.ACTIVE) {
            // Base Mensal
            const multiplier = plan.frequency === PlanFrequency.WEEKLY ? 4 : 1;
            const monthlyBasePrice = plan.price * multiplier;
            const monthlyLimit = plan.sessions_per_frequency * multiplier;

            // Soma valor do plano
            revenue += monthlyBasePrice * discountMultiplier;

            // Soma excedente se houver
            if (usageCount > monthlyLimit) {
                const extraSessions = usageCount - monthlyLimit;
                let unitPrice = plan.price_per_session;
                if (!unitPrice || unitPrice <= 0) {
                     unitPrice = plan.price / plan.sessions_per_frequency;
                }
                revenue += (extraSessions * unitPrice) * discountMultiplier;
            }
        }
    });

    return {
      totalRevenue: Math.max(0, revenue).toFixed(2),
      activeClients: clients.filter(c => c.status === ClientStatus.ACTIVE).length,
      upcomingAppointmentsCount: appointments.filter(a => new Date(a.date) >= new Date() && a.status === AppointmentStatus.PENDING).length
    };
  }, [clients, appointments, plans, plansMap, clientsMap, groupsMap]);

  const recentActivities = useMemo(() => {
    return [...appointments]
      .filter(a => a.status !== AppointmentStatus.PENDING)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [appointments]);

  if (isLoadingClients || isLoadingAppointments || isLoadingPlans) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Olá, {currentUser?.name?.split(' ')[0] || 'Profissional'}!
          </h2>
          <button onClick={() => setIsRevenueModalOpen(true)} className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors border border-gray-700">
              <ReportsIcon className="w-5 h-5" />
              <span className="hidden sm:inline">Relatório</span>
          </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard 
            icon={<RevenueIcon className="w-8 h-8"/>} 
            title="Receita Mensal (Estimada)" 
            value={isRevenueVisible ? `R$ ${totalRevenue}` : 'R$ ****'} 
            detail="Valor do Plano + Sessões Excedentes"
            toggleVisibility={
                <button onClick={() => setIsRevenueVisible(!isRevenueVisible)} className="text-gray-500 hover:text-white transition-colors">
                    {isRevenueVisible ? <EyeIcon className="w-5 h-5"/> : <EyeOffIcon className="w-5 h-5"/>}
                </button>
            }
        />
        <StatCard icon={<ClientsIcon className="w-8 h-8"/>} title="Clientes Ativos" value={activeClients.toString()} detail="Tutores com status ativo" />
        <StatCard icon={<CalendarIcon className="w-8 h-8"/>} title={`Próximos ${term}s`} value={upcomingAppointmentsCount.toString()} detail="Agendados para o futuro" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-white mb-4">Atividades Recentes</h3>
          <div className="space-y-4">
             {recentActivities.length > 0 ? recentActivities.map(app => {
                const client = clients.find(c => c.id === app.client_id);
                const group = groups.find(g => g.id === app.group_id);
                const clientPetName = client?.pets.find(p => p.id === app.pet_id)?.name;
                const displayName = (clientPetName ? `${clientPetName} (${client?.name})` : client?.name) || group?.name || 'Desconhecido';

                return (
                    <div key={app.id} className="flex justify-between items-center p-3 bg-gray-900 rounded-lg hover:bg-gray-700/50 transition-colors">
                        <div>
                            <p className="font-medium text-white">{displayName}</p>
                            <p className="text-sm text-gray-400">{app.title}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-semibold text-gray-300">{new Date(app.date).toLocaleDateString()}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                                app.status === AppointmentStatus.COMPLETED ? 'bg-green-500/20 text-green-400' :
                                app.status === AppointmentStatus.CANCELLED ? 'bg-red-500/20 text-red-400' : 'bg-gray-500/20 text-gray-400'
                            }`}>{app.status}</span>
                        </div>
                    </div>
                );
             }) : <p className="text-gray-500 text-center py-4">Nenhuma atividade recente.</p>}
          </div>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 flex flex-col">
            <h3 className="text-xl font-semibold text-white mb-4">Distribuição de Clientes</h3>
            <div className="flex-1 flex items-center justify-center">
                 <div className="text-center space-y-4">
                    <div className="inline-flex items-center justify-center w-32 h-32 rounded-full bg-gray-900 border-4 border-red-500">
                        <span className="text-3xl font-bold text-white">{clients.length}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="bg-gray-900 p-2 rounded-lg">
                            <p className="text-gray-400">Ativos</p>
                            <p className="font-bold text-green-400">{clients.filter(c => c.status === ClientStatus.ACTIVE).length}</p>
                        </div>
                         <div className="bg-gray-900 p-2 rounded-lg">
                            <p className="text-gray-400">Inativos</p>
                            <p className="font-bold text-red-400">{clients.filter(c => c.status === ClientStatus.INACTIVE).length}</p>
                        </div>
                        <div className="bg-gray-900 p-2 rounded-lg">
                            <p className="text-gray-400">Viajando</p>
                            <p className="font-bold text-blue-400">{clients.filter(c => c.status === ClientStatus.TRAVELING).length}</p>
                        </div>
                        <div className="bg-gray-900 p-2 rounded-lg">
                            <p className="text-gray-400">Grupos</p>
                            <p className="font-bold text-yellow-400">{groups.length}</p>
                        </div>
                    </div>
                 </div>
            </div>
        </div>
      </div>
      
      <RevenueReportModal isOpen={isRevenueModalOpen} onClose={() => setIsRevenueModalOpen(false)} />
    </div>
  );
};

export default Dashboard;
