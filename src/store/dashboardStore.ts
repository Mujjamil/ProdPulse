import { create } from 'zustand';
import type { ParsedWorkbook } from '../lib/excelParser';
import type { FilterState } from '../lib/aggregations';

interface DashboardState {
  // Parsed data
  workbook: ParsedWorkbook | null;
  isLoading: boolean;
  loadingProgress: string;
  error: string | null;

  // UI state
  darkMode: boolean;
  chartMode: 'loss' | 'units'; // toggle for date chart

  // Filters
  filters: FilterState;

  // Actions
  setWorkbook: (wb: ParsedWorkbook) => void;
  setLoading: (loading: boolean, progress?: string) => void;
  setError: (error: string | null) => void;
  toggleDarkMode: () => void;
  setChartMode: (mode: 'loss' | 'units') => void;
  setFilters: (filters: Partial<FilterState>) => void;
  resetFilters: () => void;
  clearWorkbook: () => void;
}

const defaultFilters: FilterState = {
  dateFrom: '',
  dateTo: '',
  agencies: [],
  shifts: [],
};

export const useDashboardStore = create<DashboardState>((set) => ({
  workbook: null,
  isLoading: false,
  loadingProgress: '',
  error: null,
  darkMode: false,
  chartMode: 'loss',
  filters: defaultFilters,

  setWorkbook: (wb) => set({ workbook: wb, isLoading: false, loadingProgress: '', error: null }),
  setLoading: (loading, progress = '') => set({ isLoading: loading, loadingProgress: progress }),
  setError: (error) => set({ error, isLoading: false }),
  toggleDarkMode: () => set(state => {
    const newDark = !state.darkMode;
    if (newDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    return { darkMode: newDark };
  }),
  setChartMode: (mode) => set({ chartMode: mode }),
  setFilters: (partial) => set(state => ({ filters: { ...state.filters, ...partial } })),
  resetFilters: () => set({ filters: defaultFilters }),
  clearWorkbook: () => set({ workbook: null, error: null, filters: defaultFilters }),
}));
