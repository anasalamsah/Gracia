import type { ActionItem, AppSettings, SavedMeeting } from '../types/gracia';

const MEETINGS_KEY = 'gracia_meetings_v1';
const TASKS_KEY = 'gracia_action_items_v1';
const SETTINGS_KEY = 'gracia_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  defaultDivision: 'Lintas Divisi',
  defaultLocation: 'PLN Indonesia Power UBP Grati',
  defaultCommFormat: 'Email formal',
  defaultCommTone: 'Profesional',
};

export function loadMeetings(): SavedMeeting[] {
  try {
    const raw = localStorage.getItem(MEETINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMeetings(meetings: SavedMeeting[]): void {
  localStorage.setItem(MEETINGS_KEY, JSON.stringify(meetings));
}

export function loadTasks(): ActionItem[] {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: ActionItem[]): void {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function clearAllLocalData(): void {
  localStorage.removeItem(MEETINGS_KEY);
  localStorage.removeItem(TASKS_KEY);
}
