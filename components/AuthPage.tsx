import React, { useState } from 'react';
import { UserRole } from '../types';
import { Logo } from './Logo';
import { EyeIcon, EyeOffIcon, MailIcon, LockIcon, UserIcon, PhoneIcon, CheckIcon, InfoIcon, ChevronLeftIcon } from './icons';
import { api } from '../services/api';

interface AuthPageProps {
  onLogin: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  onRegister: (name: string, email: string, password: string, role: UserRole, phone: string) => Promise<{ success: boolean; message?: string, confirmationRequired: boolean }>;
  initialView?: 'login' | 'register';
  onBackToLanding: () => void;
  onEnterDemoMode: () => void;
}

const InputField: React.FC<{ icon: React.ReactNode; type: string; placeholder: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; required?: boolean; children?: React.ReactNode; autoComplete?: string; }> = ({ icon, children, ...props }) => (
    <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            {icon}
        </div>
        <input {...props} className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-2.5 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"/>
        {children}
    </div>
);

const AuthPage: React.FC<AuthPageProps> = ({ onLogin, onRegister, initialView = 'login', onBackToLanding, onEnterDemoMode }) => {
  const [loginType, setLoginType] = useState<'staff' | 'client'>('staff');
  const [isRegisterView, setIsRegisterView] = useState(initialView === 'register');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [clientUsername, setClientUsername] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.ADESTRADOR);
  const [rememberMe, setRememberMe] = useState(true);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    if (loginType === 'staff') {
        const result = await onLogin(email, password);
        if (!result.success) {
          setError(result.message || 'Ocorreu um erro desconhecido.');
        }
    } else {
        const result = await api.portal.verifyClientLogin(clientUsername, password);
        if (result.success && result.clientId) {
            window.location.hash = `#portal/${result.clientId}`;
            // Force reload to ensure App.tsx picks up the hash change cleanly
            window.location.reload();
        } else {
            setError(result.message || 'Credenciais inválidas.');
        }
    }
    setIsLoading(false);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }
    if (password.length < 6) {
        setError('A senha deve ter no mínimo 6 caracteres.');
        return;
    }
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);
    const result = await onRegister(name, email, password, role, phone);
    if (!result.success) {
      setError(result.message || 'Ocorreu um erro desconhecido.');
    } else if (result.confirmationRequired) {
      setSuccessMessage('Cadastro realizado! Por favor, verifique seu e-mail para confirmar sua conta.');
      setIsRegisterView(false);
    }
    setIsLoading(false);
  };

  const resetForm = () => {
    setName(''); setEmail(''); setPhone(''); setPassword(''); setConfirmPassword(''); setClientUsername('');
    setRole(UserRole.ADESTRADOR); setError(null); setSuccessMessage(null);
  }

  const toggleView = () => {
    setIsRegisterView(!isRegisterView);
    resetForm();
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-black text-white p-4 relative">
      <button 
        onClick={onBackToLanding} 
        className="absolute top-4 left-4 sm:top-6 sm:left-6 text-gray-400 hover:text-white transition-colors z-10 p-2 bg-gray-800/50 rounded-full hover:bg-gray-700/80"
        aria-label="Voltar para a página inicial"
      >
        <ChevronLeftIcon className="w-6 h-6" />
      </button>
      <div className="w-full max-w-md mx-auto">
        <div className="text-center mb-8">
            <Logo />
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-xl shadow-2xl p-8">
            {!isRegisterView && (
                <div className="flex bg-gray-700/50 p-1 rounded-lg mb-6">
                    <button 
                        onClick={() => { setLoginType('staff'); resetForm(); }}
                        className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${loginType === 'staff' ? 'bg-gray-600 text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
                    >
                        Profissional
                    </button>
                    <button 
                        onClick={() => { setLoginType('client'); resetForm(); }}
                        className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${loginType === 'client' ? 'bg-red-500 text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
                    >
                        Sou Cliente
                    </button>
                </div>
            )}

            <h2 className="text-2xl font-bold text-center text-white mb-2">
                {isRegisterView ? 'Crie sua Conta' : (loginType === 'staff' ? 'Acesse sua Conta' : 'Portal do Cliente')}
            </h2>
            <p className="text-center text-gray-400 text-sm mb-6">
                {isRegisterView ? 'Comece a gerenciar seu negócio pet.' : (loginType === 'staff' ? 'Bem-vindo(a) de volta!' : 'Acesse seus agendamentos e planos.')}
            </p>

            {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-3 rounded-lg mb-4 flex items-center gap-2 animate-fade-in-fast"><InfoIcon className="w-5 h-5 shrink-0" /> {error}</div>}
            {successMessage && <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm p-3 rounded-lg mb-4 flex items-center gap-2 animate-fade-in-fast"><CheckIcon className="w-5 h-5 shrink-0" /> {successMessage}</div>}

            <form onSubmit={isRegisterView ? handleRegisterSubmit : handleLoginSubmit} className="space-y-4">
              {isRegisterView && (
                <>
                  <InputField icon={<UserIcon className="w-5 h-5"/>} type="text" placeholder="Seu Nome Completo" value={name} onChange={e => setName(e.target.value)} required autoComplete="name" />
                  <InputField icon={<PhoneIcon className="w-5 h-5"/>} type="tel" placeholder="Telefone (Opcional)" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" />
                </>
              )}
              
              {loginType === 'staff' || isRegisterView ? (
                  <InputField icon={<MailIcon className="w-5 h-5"/>} type="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
              ) : (
                  <InputField icon={<UserIcon className="w-5 h-5"/>} type="text" placeholder="Usuário do Portal" value={clientUsername} onChange={e => setClientUsername(e.target.value)} required autoComplete="username" />
              )}
              
              <InputField 
                icon={<LockIcon className="w-5 h-5"/>} 
                type={showPassword ? 'text' : 'password'} 
                placeholder="Senha" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                required 
                autoComplete={isRegisterView ? "new-password" : "current-password"}
              >
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white">
                  {showPassword ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                </button>
              </InputField>
              
              {isRegisterView && (
                <>
                  <InputField icon={<LockIcon className="w-5 h-5"/>} type="password" placeholder="Confirme sua Senha" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required autoComplete="new-password" />
                  <div>
                    <select value={role} onChange={e => setRole(e.target.value as UserRole)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition">
                        {Object.values(UserRole).map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </>
              )}

              {!isRegisterView && (
                <div className="flex items-center justify-between">
                  <label className="flex items-center text-sm text-gray-400 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 text-red-600 bg-gray-900 border-gray-600 rounded focus:ring-red-500 focus:ring-offset-gray-800"
                    />
                    <span className="ml-2">Mantenha-me conectado</span>
                  </label>
                </div>
              )}

              <button type="submit" disabled={isLoading} className="!mt-6 w-full bg-red-500 text-black font-bold py-3 px-4 rounded-lg hover:bg-red-400 transition-colors disabled:opacity-50 disabled:cursor-wait">
                {isLoading ? 'Carregando...' : (isRegisterView ? 'Cadastrar' : 'Entrar')}
              </button>
            </form>

            <div className="text-center mt-6">
              <button onClick={toggleView} className="text-sm text-red-400 hover:text-red-300 font-medium transition-colors disabled:opacity-50">
                {isRegisterView ? 'Já tem uma conta? Faça login' : 'Não tem uma conta? Cadastre-se (Profissionais)'}
              </button>
            </div>
            
            <div className="relative flex py-5 items-center">
                <div className="flex-grow border-t border-gray-600"></div>
                <span className="flex-shrink mx-4 text-gray-400 text-sm">OU</span>
                <div className="flex-grow border-t border-gray-600"></div>
            </div>

            <button
                onClick={onEnterDemoMode}
                className="w-full border border-white/20 text-white font-semibold py-3 px-4 rounded-lg hover:bg-white/5 transition-colors"
            >
                Explorar Demonstração
            </button>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;