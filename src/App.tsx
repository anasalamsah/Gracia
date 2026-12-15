import { useEffect, useState } from 'react';
import { Menu, Sun, Moon } from 'lucide-react';
import type {
  ActionItem,
  AppSettings,
  NavPage,
  SavedMeeting,
  TaskStatus,
} from './types/gracia';
import {
  clearAllLocalData,
  loadMeetings,
  loadSettings,
  loadTasks,
  saveMeetings,
  saveSettings,
  saveTasks,
} from './utils/storage';
import { upsertMeetingAndTasks } from './utils/meetingLogic';
import { Sidebar } from './components/Sidebar';
import { GraciaLogo } from './components/GraciaLogo';
import { DashboardView } from './components/DashboardView';
import { CreateMinutesView } from './components/CreateMinutesView';
import { HistoryView } from './components/HistoryView';
import { ActionTrackerView } from './components/ActionTrackerView';
import { GuideView } from './components/GuideView';
import { SettingsView } from './components/SettingsView';

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  create: 'Buat Notulen',
  history: 'Riwayat Rapat',
  tracker: 'Action Tracker',
  guide: 'Panduan Penggunaan',
  settings: 'Pengaturan',
};

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [meetings, setMeetings] = useState<SavedMeeting[]>(() => loadMeetings());
  const [tasks, setTasks] = useState<ActionItem[]>(() => loadTasks());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  // State for opening Create/Review view with blank, simulation, or existing meeting
  const [createKey, setCreateKey] = useState<number>(1);
  const [editingMeeting, setEditingMeeting] = useState<SavedMeeting | null>(null);
  const [createInitialMode, setCreateInitialMode] = useState<'blank' | 'simulation'>('blank');

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  const toggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const navigateToCreateBlank = () => {
    setEditingMeeting(null);
    setCreateInitialMode('blank');
    setCreateKey((k) => k + 1);
    setActivePage('create');
  };

  const navigateToCreateSimulation = () => {
    setEditingMeeting(null);
    setCreateInitialMode('simulation');
    setCreateKey((k) => k + 1);
    setActivePage('create');
  };

  const handleOpenMeeting = (meeting: SavedMeeting) => {
    setEditingMeeting(meeting);
    setCreateInitialMode('blank');
    setCreateKey((k) => k + 1);
    setActivePage('create');
  };

  const handleSaveMeeting = (meetingToSave: SavedMeeting) => {
    const result = upsertMeetingAndTasks(meetings, tasks, meetingToSave);
    setMeetings(result.meetings);
    setTasks(result.tasks);
    saveMeetings(result.meetings);
    saveTasks(result.tasks);
    return { isUpdate: result.isUpdate };
  };

  const handleDeleteMeeting = (meetingId: string) => {
    const nextMeetings = meetings.filter((m) => m.id !== meetingId);
    const nextTasks = tasks.filter((t) => t.meetingId !== meetingId);
    setMeetings(nextMeetings);
    setTasks(nextTasks);
    saveMeetings(nextMeetings);
    saveTasks(nextTasks);
  };

  const handleUpdateTaskStatus = (taskId: string, newStatus: TaskStatus) => {
    const nowIso = new Date().toISOString();
    const nextTasks = tasks.map((t) =>
      t.id === taskId ? { ...t, status: newStatus, updatedAt: nowIso } : t
    );
    setTasks(nextTasks);
    saveTasks(nextTasks);

    // Keep embedded meeting actionItems in sync
    const nextMeetings = meetings.map((m) => ({
      ...m,
      analysis: {
        ...m.analysis,
        actionItems: m.analysis.actionItems.map((a) =>
          a.id === taskId ? { ...a, status: newStatus, updatedAt: nowIso } : a
        ),
      },
    }));
    setMeetings(nextMeetings);
    saveMeetings(nextMeetings);
  };

  const handleDeleteTask = (taskId: string) => {
    const nextTasks = tasks.filter((t) => t.id !== taskId);
    setTasks(nextTasks);
    saveTasks(nextTasks);

    const nextMeetings = meetings.map((m) => ({
      ...m,
      analysis: {
        ...m.analysis,
        actionItems: m.analysis.actionItems.filter((a) => a.id !== taskId),
      },
    }));
    setMeetings(nextMeetings);
    saveMeetings(nextMeetings);
  };

  const handleClearAllData = () => {
    clearAllLocalData();
    setMeetings([]);
    setTasks([]);
  };

  const handleSidebarNav = (page: NavPage) => {
    if (page === 'create' && activePage !== 'create') {
      setEditingMeeting(null);
      setCreateInitialMode('blank');
      setCreateKey((k) => k + 1);
    }
    setActivePage(page);
  };

  return (
    <div className="min-h-screen flex bg-[#F5F8FC] dark:bg-[#0B1424] text-[#10213B] dark:text-slate-100 transition-colors duration-200">
      <Sidebar
        activePage={activePage}
        onNavigate={handleSidebarNav}
        theme={settings.theme}
        onToggleTheme={toggleTheme}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Context Header (Mobile + Desktop breadcrumb) */}
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0F1C31]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/90 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka menu navigasi"
                className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="lg:hidden">
                <GraciaLogo compact />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                  GRACIA · PLN Indonesia Power UBP Grati
                </p>
                <h2 className="text-sm sm:text-base font-bold text-[#10213B] dark:text-white truncate">
                  {PAGE_TITLES[activePage]}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  settings.theme === 'light'
                    ? 'Aktifkan mode gelap'
                    : 'Aktifkan mode terang'
                }
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {settings.theme === 'light' ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4 text-[#F5B942]" />
                )}
              </button>

              {activePage !== 'dashboard' && activePage !== 'create' && (
                <button
                  type="button"
                  onClick={navigateToCreateBlank}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] transition-colors whitespace-nowrap"
                >
                  + Buat Notulen Baru
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-7xl mx-auto">
            {activePage === 'dashboard' && (
              <DashboardView
                meetings={meetings}
                tasks={tasks}
                onCreateNew={navigateToCreateBlank}
                onTrySimulation={navigateToCreateSimulation}
                onOpenMeeting={handleOpenMeeting}
                onOpenTracker={() => setActivePage('tracker')}
              />
            )}

            {activePage === 'create' && (
              <CreateMinutesView
                key={createKey}
                settings={settings}
                initialMeeting={editingMeeting}
                initialMode={createInitialMode}
                isSavedInHistory={(id) => meetings.some((m) => m.id === id)}
                onSaveMeeting={handleSaveMeeting}
              />
            )}

            {activePage === 'history' && (
              <HistoryView
                meetings={meetings}
                onOpenMeeting={handleOpenMeeting}
                onDeleteMeeting={handleDeleteMeeting}
                onClearAllData={handleClearAllData}
                onCreateNew={navigateToCreateBlank}
              />
            )}

            {activePage === 'tracker' && (
              <ActionTrackerView
                tasks={tasks}
                onUpdateTaskStatus={handleUpdateTaskStatus}
                onDeleteTask={handleDeleteTask}
                onCreateNewMeeting={navigateToCreateBlank}
              />
            )}

            {activePage === 'guide' && <GuideView />}

            {activePage === 'settings' && (
              <SettingsView
                settings={settings}
                meetingsCount={meetings.length}
                tasksCount={tasks.length}
                onUpdateSettings={setSettings}
                onClearAllData={handleClearAllData}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
