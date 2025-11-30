// A simple UUID generator that works in all environments
export const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// Returns "YYYY-MM-DD" based on the local timezone of the date object
export const toLocalISOString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Parses "YYYY-MM-DD" string into a Date object set to local midnight (00:00:00)
export const parseLocalDate = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

// Helper to determine the best public URL for sharing
export const getPublicUrl = (): string => {
    if (typeof window === 'undefined') return '';
    
    // If a specific environment variable is set for the public URL, use it.
    // This is useful for production deployments where internal IP/localhost shouldn't be shared.
    // @ts-ignore
    if (import.meta.env.VITE_PUBLIC_URL) {
        // @ts-ignore
        return import.meta.env.VITE_PUBLIC_URL;
    }

    // Fallback to window.location.origin
    let origin = window.location.origin;

    // Warning for localhost development sharing
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
        console.warn("Atenção: Links gerados em localhost só funcionarão neste computador. Para acesso externo, use o IP da rede ou hospede a aplicação.");
    }

    return origin;
};