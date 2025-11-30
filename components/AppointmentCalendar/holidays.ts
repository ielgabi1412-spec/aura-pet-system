import { HolidayEvent } from '../../types';

const addDays = (date: Date, days: number) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

// Algoritmo de Gauss para calcular a Páscoa
const getEasterDate = (year: number): Date => {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31) - 1; // 0-indexed month
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    
    return new Date(year, month, day);
};

export const getHolidays = (year: number): HolidayEvent[] => {
    const easter = getEasterDate(year);
    const carnaval = addDays(easter, -47);
    const sextaFeiraSanta = addDays(easter, -2);
    const corpusChristi = addDays(easter, 60);

    const holidays: { date: Date, title: string }[] = [
        { date: new Date(year, 0, 1), title: 'Confraternização Universal' },
        { date: carnaval, title: 'Carnaval' },
        { date: sextaFeiraSanta, title: 'Sexta-feira Santa' },
        { date: easter, title: 'Páscoa' },
        { date: new Date(year, 3, 21), title: 'Tiradentes' },
        { date: new Date(year, 4, 1), title: 'Dia do Trabalho' },
        { date: corpusChristi, title: 'Corpus Christi' },
        { date: new Date(year, 8, 7), title: 'Independência do Brasil' },
        { date: new Date(year, 9, 12), title: 'Nossa Senhora Aparecida' },
        { date: new Date(year, 10, 2), title: 'Finados' },
        { date: new Date(year, 10, 15), title: 'Proclamação da República' },
        { date: new Date(year, 10, 20), title: 'Dia da Consciência Negra' },
        { date: new Date(year, 11, 25), title: 'Natal' },
    ];

    return holidays.map((h, index) => ({
        id: `holiday-${year}-${index}`,
        title: h.title,
        date: h.date,
        source: 'holiday'
    }));
};