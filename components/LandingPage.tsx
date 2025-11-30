import React from 'react';
import { Logo } from './Logo';
import { CalendarIcon, ClipboardList, ClientsIcon } from './icons';

interface LandingPageProps {
  onNavigateToAuth: (view: 'login' | 'register') => void;
  onEnterDemoMode: () => void;
}

const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; description: string; delay: string }> = ({ icon, title, description, delay }) => (
  <div className="p-8 rounded-2xl bg-gray-900/50 border border-white/5 animate-fade-in-up" style={{ animationDelay: delay }}>
    <div className="mb-6 w-12 h-12 flex items-center justify-center rounded-xl bg-gradient-to-br from-red-500/20 to-transparent border border-white/10 text-red-500">
      {icon}
    </div>
    <h3 className="text-xl font-semibold mb-3 text-white">{title}</h3>
    <p className="text-gray-400 leading-relaxed">{description}</p>
  </div>
);

const StepCard: React.FC<{ number: string; title: string; description: string; delay: string }> = ({ number, title, description, delay }) => (
  <div className="text-center md:text-left animate-fade-in-up" style={{ animationDelay: delay }}>
    <p className="text-5xl font-bold text-red-500 mb-4">{number}</p>
    <h3 className="text-2xl font-semibold text-white mb-2">{title}</h3>
    <p className="text-gray-400 max-w-sm mx-auto md:mx-0">{description}</p>
  </div>
);


const LandingPage: React.FC<LandingPageProps> = ({ onNavigateToAuth, onEnterDemoMode }) => {
    return (
        <div className="bg-black text-white font-sans antialiased overflow-x-hidden">
            <header className="fixed top-0 left-0 right-0 z-50 animate-fade-in">
                <div className="container mx-auto px-6 py-4 flex justify-between items-center">
                    <Logo />
                    <button onClick={() => onNavigateToAuth('login')} className="border border-red-500 text-red-500 font-semibold py-2 px-6 rounded-lg hover:bg-red-500/10 transition-colors text-sm">
                        Acessar
                    </button>
                </div>
            </header>

            <main>
                <section className="relative min-h-screen flex items-center justify-center text-center pt-24 pb-12 px-6 overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-black z-10"></div>
                    <div className="absolute inset-[-20%] animate-pulse" style={{ animationDuration: '8s' }}>
                      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500/10 rounded-full filter blur-3xl opacity-50"></div>
                      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-white/5 rounded-full filter blur-3xl opacity-50"></div>
                    </div>
                    
                    <div className="relative z-20">
                        <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-b from-white to-gray-400 animate-fade-in-up">
                            A Gestão Pet, <br /> Reinventada.
                        </h1>
                        <p className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto mb-10 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                            Organização, elegância e controle total para o seu negócio. Dedique mais tempo à sua paixão, nós cuidamos do resto.
                        </p>
                        <div className="flex justify-center items-center gap-4 flex-wrap animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                            <button onClick={() => onNavigateToAuth('register')} className="bg-red-500 text-white font-bold py-3 px-8 rounded-lg hover:bg-red-600 transition-all transform hover:scale-105">
                                Começar Gratuitamente
                            </button>
                            <button onClick={onEnterDemoMode} className="border border-white/20 text-white font-semibold py-3 px-8 rounded-lg hover:bg-white/5 transition-colors">
                                Explorar Demonstração
                            </button>
                        </div>
                    </div>
                </section>
                
                <section id="features" className="py-20 md:py-32 px-6">
                    <div className="container mx-auto text-center">
                        <h2 className="text-3xl md:text-5xl font-bold mb-4 text-white animate-fade-in-up">Ferramentas de Elite.</h2>
                        <p className="text-gray-400 mb-16 max-w-xl mx-auto animate-fade-in-up" style={{ animationDelay: '0.1s' }}>Funcionalidades criadas para profissionais que não se contentam com o básico.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            <FeatureCard icon={<ClientsIcon className="w-7 h-7" />} title="Clientes & Pets" description="Um perfil completo para cada cliente, com todos os seus pets, históricos e preferências." delay="0.2s" />
                            <FeatureCard icon={<CalendarIcon className="w-7 h-7" />} title="Agenda Inteligente" description="Visualize e gerencie seus compromissos com agendamentos recorrentes e integrações." delay="0.3s" />
                            <FeatureCard icon={<ClipboardList className="w-7 h-7" />} title="Planos Personalizados" description="Crie pacotes de serviços e planos de assinatura, automatizando o controle de sessões." delay="0.4s" />
                        </div>
                    </div>
                </section>
                
                <section className="py-20 md:py-32 px-6 bg-gray-900/30">
                     <div className="container mx-auto text-center">
                         <h2 className="text-3xl md:text-5xl font-bold mb-16 text-white animate-fade-in-up">Simplicidade em Foco</h2>
                         <div className="flex flex-col md:flex-row justify-center items-center md:items-start gap-12 md:gap-8">
                            <div className="flex-1 max-w-sm"><StepCard number="01" title="Cadastre-se" description="Crie sua conta em segundos e personalize seu perfil profissional." delay="0.2s" /></div>
                            <div className="flex-1 max-w-sm"><StepCard number="02" title="Organize" description="Adicione seus clientes, pets e crie seus planos de serviço com facilidade." delay="0.3s" /></div>
                            <div className="flex-1 max-w-sm"><StepCard number="03" title="Evolua" description="Gerencie sua agenda e finanças para focar no crescimento do seu negócio." delay="0.4s" /></div>
                         </div>
                    </div>
                </section>

                <section id="testimonials" className="py-20 md:py-32 px-6">
                    <div className="container mx-auto text-center">
                        <h2 className="text-3xl md:text-5xl font-bold mb-16 text-white animate-fade-in-up">Profissionais que confiam na Aura Pet</h2>
                         <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
                           <div className="p-8 rounded-2xl bg-gray-900/50 border border-white/5 text-left animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                               <p className="text-xl text-gray-300 mb-6 leading-relaxed">"O Aura Pet transformou a organização do meu negócio. A agenda inteligente e os relatórios me economizam horas toda semana. Indispensável!"</p>
                               <div className="flex items-center">
                                   <div className="ml-4">
                                       <h4 className="font-semibold text-white">Juliana S.</h4>
                                       <p className="text-sm text-gray-400">Adestradora</p>
                                   </div>
                               </div>
                           </div>
                           <div className="p-8 rounded-2xl bg-gray-900/50 border border-white/5 text-left animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                               <p className="text-xl text-gray-300 mb-6 leading-relaxed">"Finalmente um sistema que entende as nossas necessidades. O controle de clientes e pets é fantástico e o visual é muito profissional."</p>
                               <div className="flex items-center">
                                   <div className="ml-4">
                                       <h4 className="font-semibold text-white">Ricardo M.</h4>
                                       <p className="text-sm text-gray-400">Groomer</p>
                                   </div>
                               </div>
                           </div>
                       </div>
                    </div>
                </section>

                <section className="py-20 md:py-32 px-6">
                    <div className="container mx-auto text-center max-w-3xl animate-fade-in-up">
                         <h2 className="text-4xl md:text-6xl font-bold mb-6 text-white">Pronto para transformar seu negócio?</h2>
                         <p className="text-gray-300 mb-10 text-lg">
                             Otimize seu tempo, encante seus clientes e eleve o padrão do seu serviço.
                         </p>
                         <button onClick={() => onNavigateToAuth('register')} className="bg-red-500 text-white font-bold py-4 px-10 text-lg rounded-lg hover:bg-red-600 transition-all transform hover:scale-105">
                            Criar minha conta
                        </button>
                    </div>
                </section>
            </main>
            
            <footer className="border-t border-white/10">
                <div className="container mx-auto px-6 py-8 flex flex-col items-center justify-center text-gray-500 text-sm">
                    <Logo />
                    <p className="mt-4">&copy; {new Date().getFullYear()} Aura Pet. Potencializando o cuidado.</p>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;