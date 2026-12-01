import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { STORAGE_KEYS } from '@/utils/constants';

export type ThemeMode = 'light' | 'dark';
export type TaskViewMode = 'board' | 'list';

export interface UiState {
  sidebarOpen: boolean;
  sidebarMobileOpen: boolean;
  theme: ThemeMode;
  taskViewMode: TaskViewMode;
  activeModal: string | null;
}

function readStoredTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.THEME);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Fallback to light
  }
  return 'light';
}

function readStoredSidebarOpen(): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.SIDEBAR_OPEN);
    if (stored === 'false') {
      return false;
    }
  } catch {
    // Default open
  }
  return true;
}

function readStoredTaskViewMode(): TaskViewMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.TASK_VIEW_MODE);
    if (stored === 'board' || stored === 'list') {
      return stored;
    }
  } catch {
    // Default list
  }
  return 'list';
}

function persistItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage failures
  }
}

const initialState: UiState = {
  sidebarOpen: readStoredSidebarOpen(),
  sidebarMobileOpen: false,
  theme: readStoredTheme(),
  taskViewMode: readStoredTaskViewMode(),
  activeModal: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
      persistItem(STORAGE_KEYS.SIDEBAR_OPEN, String(state.sidebarOpen));
    },
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload;
      persistItem(STORAGE_KEYS.SIDEBAR_OPEN, String(action.payload));
    },
    setSidebarMobileOpen(state, action: PayloadAction<boolean>) {
      state.sidebarMobileOpen = action.payload;
    },
    toggleTheme(state) {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      persistItem(STORAGE_KEYS.THEME, state.theme);
    },
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
      persistItem(STORAGE_KEYS.THEME, action.payload);
    },
    setTaskViewMode(state, action: PayloadAction<TaskViewMode>) {
      state.taskViewMode = action.payload;
      persistItem(STORAGE_KEYS.TASK_VIEW_MODE, action.payload);
    },
    openModal(state, action: PayloadAction<string>) {
      state.activeModal = action.payload;
    },
    closeModal(state) {
      state.activeModal = null;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarOpen,
  setSidebarMobileOpen,
  toggleTheme,
  setTheme,
  setTaskViewMode,
  openModal,
  closeModal,
} = uiSlice.actions;

export default uiSlice.reducer;

