import { useEffect, useMemo, useState } from 'react';
import { Menu, Sun, Moon, LogOut, AlertTriangle, X } from 'lucide-react';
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
import { useFirebaseAuth } from './contexts/FirebaseContext';
import { getFriendlyFirestoreMessage } from './utils/firestoreErrors';
import {
  clearAllUserCloudData,
  deleteMeetingInFirestore,
  deleteTaskInFirestore,
  ensureUserWorkspace,
  loadUserSettingsDoc,
  saveMeetingAndTasksToFirestore,
  saveUserSettingsDoc,
  subscribeUserActionItems,
  subscribeUserMeetings,
  syncLocalMeetingsToCloud,
  updateTaskStatusInFirestore,
} from './utils/firestoreService';
import { Sidebar, MobileBottomNav } from './components/Sidebar';
import { GraciaLogo } from './components/GraciaLogo';
import { DashboardView } from './components/DashboardView';
import { CreateMinutesView } from './components/CreateMinutesView';
import { HistoryView } from './components/HistoryView';
import { ActionTrackerView } from './components/ActionTrackerView';
import { GuideView } from './components/GuideView';
import { SettingsView } from './components/SettingsView';
import { AuthGateView } from './components/AuthGateView';
import { isAuthorizedEmail } from './utils/authAllowlist';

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

  const {
    authReady,
    user,
    authLoading,
    authError,
    accessDenied,
    rejectedEmail,
    clearAuthError,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

  // Local mode storage state
  const [localMeetings, setLocalMeetings] = useState<SavedMeeting[]>(() => loadMeetings());
  const [localTasks, setLocalTasks] = useState<ActionItem[]>(() => loadTasks());
  const [localSettings, setLocalSettings] = useState<AppSettings>(() => loadSettings());

  // Cloud Firestore state (active when authenticated)
  const [cloudMeetings, setCloudMeetings] = useState<SavedMeeting[]>([]);
  const [cloudTasks, setCloudTasks] = useState<ActionItem[]>([]);
  const [cloudSettings, setCloudSettings] = useState<AppSettings | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncingLocal, setIsSyncingLocal] = useState(false);

  // State for opening Create/Review view with blank, simulation, or existing meeting
  const [createKey, setCreateKey] = useState<number>(1);
  const [editingMeeting, setEditingMeeting] = useState<SavedMeeting | null>(null);
  const [createInitialMode, setCreateInitialMode] = useState<'blank' | 'simulation'>('blank');

  const authorizedUser =
    authReady && user && isAuthorizedEmail(user.email, user.emailVerified) ? user : null;
  const isCloudSynced = Boolean(authorizedUser);
  const meetings = isCloudSynced ? cloudMeetings : localMeetings;
  const tasks = isCloudSynced ? cloudTasks : localTasks;
  const settings = isCloudSynced && cloudSettings ? cloudSettings : localSettings;

  const localUnsyncedCount = useMemo(() => {
    if (!isCloudSynced) return 0;
    const cloudIds = new Set(cloudMeetings.map((m) => m.id));
    return localMeetings.filter((m) => !cloudIds.has(m.id)).length;
  }, [isCloudSynced, localMeetings, cloudMeetings]);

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

  // Auth-gated Firestore workspace initialization & live sync listeners
  useEffect(() => {
    if (!authReady) return;
    if (!authorizedUser) {
      setCloudMeetings([]);
      setCloudTasks([]);
      setCloudSettings(null);
      setSyncError(null);
      return;
    }

    let cancelled = false;
    let unsubMeetings: (() => void) | undefined;
    let unsubTasks: (() => void) | undefined;

    const uid = authorizedUser.uid;

    (async () => {
      try {
        await ensureUserWorkspace(authorizedUser, loadSettings());
        if (cancelled) return;

        const remoteSettings = await loadUserSettingsDoc(uid);
        if (!cancelled && remoteSettings) {
          setCloudSettings(remoteSettings);
        }

        unsubMeetings = subscribeUserMeetings(
          uid,
          (items) => {
            if (!cancelled) setCloudMeetings(items);
          },
          (err) => {
            if (!cancelled) setSyncError(getFriendlyFirestoreMessage(err));
          }
        );

        unsubTasks = subscribeUserActionItems(
          uid,
          (items) => {
            if (!cancelled) setCloudTasks(items);
          },
          (err) => {
            if (!cancelled) setSyncError(getFriendlyFirestoreMessage(err));
          }
        );
      } catch (err) {
        if (!cancelled) {
          setSyncError(getFriendlyFirestoreMessage(err));
        }
      }
    })();

    return () => {
      cancelled = true;
      if (unsubMeetings) unsubMeetings();
      if (unsubTasks) unsubTasks();
    };
  }, [authReady, authorizedUser]);

  const handleUpdateSettings = async (next: AppSettings) => {
    setLocalSettings(next);
    saveSettings(next);
    if (isCloudSynced && user) {
      setCloudSettings(next);
      try {
        await saveUserSettingsDoc(user.uid, next);
      } catch (err) {
        setSyncError(getFriendlyFirestoreMessage(err));
      }
    }
  };

  const toggleTheme = () => {
    const next: AppSettings = {
      ...settings,
      theme: settings.theme === 'light' ? 'dark' : 'light',
    };
    void handleUpdateSettings(next);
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

  const handleSaveMeeting = async (
    meetingToSave: SavedMeeting
  ): Promise<{ isUpdate: boolean }> => {
    if (isCloudSynced && user) {
      try {
        return await saveMeetingAndTasksToFirestore(
          user.uid,
          meetingToSave,
          cloudMeetings,
          cloudTasks
        );
      } catch (err) {
        const msg = getFriendlyFirestoreMessage(err);
        setSyncError(msg);
        throw new Error(msg);
      }
    }

    const result = upsertMeetingAndTasks(localMeetings, localTasks, meetingToSave);
    setLocalMeetings(result.meetings);
    setLocalTasks(result.tasks);
    saveMeetings(result.meetings);
    saveTasks(result.tasks);
    return { isUpdate: result.isUpdate };
  };

  const handleDeleteMeeting = async (meetingId: string) => {
    if (isCloudSynced && user) {
      const linkedTaskIds = cloudTasks
        .filter((t) => t.meetingId === meetingId)
        .map((t) => t.id);
      try {
        await deleteMeetingInFirestore(user.uid, meetingId, linkedTaskIds);
      } catch (err) {
        setSyncError(getFriendlyFirestoreMessage(err));
      }
      return;
    }

    const nextMeetings = localMeetings.filter((m) => m.id !== meetingId);
    const nextTasks = localTasks.filter((t) => t.meetingId !== meetingId);
    setLocalMeetings(nextMeetings);
    setLocalTasks(nextTasks);
    saveMeetings(nextMeetings);
    saveTasks(nextTasks);
  };

  const handleUpdateTaskStatus = async (taskId: string, newStatus: TaskStatus) => {
    if (isCloudSynced && user) {
      const targetTask = cloudTasks.find((t) => t.id === taskId);
      const relatedMeeting = targetTask
        ? cloudMeetings.find((m) => m.id === targetTask.meetingId)
        : undefined;
      try {
        await updateTaskStatusInFirestore(user.uid, taskId, newStatus, relatedMeeting);
      } catch (err) {
        setSyncError(getFriendlyFirestoreMessage(err));
      }
      return;
    }

    const nowIso = new Date().toISOString();
    const nextTasks = localTasks.map((t) =>
      t.id === taskId ? { ...t, status: newStatus, updatedAt: nowIso } : t
    );
    setLocalTasks(nextTasks);
    saveTasks(nextTasks);

    const nextMeetings = localMeetings.map((m) => ({
      ...m,
      analysis: {
        ...m.analysis,
        actionItems: m.analysis.actionItems.map((a) =>
          a.id === taskId ? { ...a, status: newStatus, updatedAt: nowIso } : a
        ),
      },
    }));
    setLocalMeetings(nextMeetings);
    saveMeetings(nextMeetings);
  };

  const handleDeleteTask = async (taskId: string) => {
    if (isCloudSynced && user) {
      const targetTask = cloudTasks.find((t) => t.id === taskId);
      const relatedMeeting = targetTask
        ? cloudMeetings.find((m) => m.id === targetTask.meetingId)
        : undefined;
      try {
        await deleteTaskInFirestore(user.uid, taskId, relatedMeeting);
      } catch (err) {
        setSyncError(getFriendlyFirestoreMessage(err));
      }
      return;
    }

    const nextTasks = localTasks.filter((t) => t.id !== taskId);
    setLocalTasks(nextTasks);
    saveTasks(nextTasks);

    const nextMeetings = localMeetings.map((m) => ({
      ...m,
      analysis: {
        ...m.analysis,
        actionItems: m.analysis.actionItems.filter((a) => a.id !== taskId),
      },
    }));
    setLocalMeetings(nextMeetings);
    saveMeetings(nextMeetings);
  };

  const handleClearAllData = async () => {
    if (isCloudSynced && user) {
      try {
        await clearAllUserCloudData(
          user.uid,
          cloudMeetings.map((m) => m.id),
          cloudTasks.map((t) => t.id)
        );
      } catch (err) {
        setSyncError(getFriendlyFirestoreMessage(err));
      }
      return;
    }

    clearAllLocalData();
    setLocalMeetings([]);
    setLocalTasks([]);
  };

  const handleSyncLocalToCloud = async (): Promise<number> => {
    if (!isCloudSynced || !user) return 0;
    setIsSyncingLocal(true);
    try {
      return await syncLocalMeetingsToCloud(
        user.uid,
        localMeetings,
        cloudMeetings,
        cloudTasks
      );
    } catch (err) {
      setSyncError(getFriendlyFirestoreMessage(err));
      return 0;
    } finally {
      setIsSyncingLocal(false);
    }
  };

  const handleSidebarNav = (page: NavPage) => {
    if (page === 'create' && activePage !== 'create') {
      setEditingMeeting(null);
      setCreateInitialMode('blank');
      setCreateKey((k) => k + 1);
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeErrorBanner = authError || syncError;

  if (!authReady || !authorizedUser) {
    return (
      <AuthGateView
        authReady={authReady}
        authLoading={authLoading}
        authError={authError}
        accessDenied={accessDenied}
        rejectedEmail={rejectedEmail}
        theme={settings.theme}
        onToggleTheme={toggleTheme}
        onSignIn={signInWithGoogle}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F5F8FC] dark:bg-[#0B1424] text-[#10213B] dark:text-slate-100 transition-colors duration-200">
      <Sidebar
        activePage={activePage}
        onNavigate={handleSidebarNav}
        theme={settings.theme}
        onToggleTheme={toggleTheme}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        user={user}
        authLoading={authLoading}
        onSignIn={signInWithGoogle}
        onSignOut={signOutUser}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Context Header (Compact on mobile, breadcrumb + controls on desktop) */}
        <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#0F1C31]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/90 px-4 sm:px-6 lg:px-8 py-1.5 sm:py-3.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka menu navigasi"
                className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="lg:hidden shrink-0">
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

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSidebarNav('settings')}
                aria-label="Pengaturan akun Google"
                className="min-h-[44px] sm:min-h-0 flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {authorizedUser.photoURL ? (
                  <img
                    src={authorizedUser.photoURL}
                    alt={authorizedUser.displayName || 'Akun'}
                    className="w-6 h-6 rounded-full object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[#0077B6] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {(authorizedUser.displayName || authorizedUser.email || 'G')
                      .charAt(0)
                      .toUpperCase()}
                  </span>
                )}
                <span className="hidden md:inline text-xs font-semibold text-[#10213B] dark:text-slate-200 max-w-[140px] truncate">
                  {authorizedUser.displayName || authorizedUser.email}
                </span>
              </button>

              <button
                type="button"
                onClick={signOutUser}
                disabled={authLoading}
                aria-label="Logout"
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50/90 dark:bg-red-950/40 border border-red-200/80 dark:border-red-800/60 hover:bg-red-100 dark:hover:bg-red-950/70 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Logout</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  settings.theme === 'light'
                    ? 'Aktifkan mode gelap'
                    : 'Aktifkan mode terang'
                }
                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:p-2 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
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
                  className="hidden sm:inline-flex px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] transition-colors whitespace-nowrap"
                >
                  + Buat Notulen Baru
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 lg:pb-8">
          <div className="max-w-7xl mx-auto space-y-4">
            {activeErrorBanner && (
              <div
                role="alert"
                className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>{activeErrorBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setSyncError(null);
                  }}
                  aria-label="Tutup pemberitahuan"
                  className="p-1 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/50 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {activePage === 'dashboard' && (
              <DashboardView
                meetings={meetings}
                tasks={tasks}
                isCloudSynced={isCloudSynced}
                onCreateNew={navigateToCreateBlank}
                onTrySimulation={navigateToCreateSimulation}
                onOpenMeeting={handleOpenMeeting}
                onOpenTracker={() => handleSidebarNav('tracker')}
              />
            )}

            {activePage === 'create' && (
              <CreateMinutesView
                key={createKey}
                settings={settings}
                initialMeeting={editingMeeting}
                initialMode={createInitialMode}
                isSavedInHistory={(id) => meetings.some((m) => m.id === id)}
                isCloudSynced={isCloudSynced}
                onSaveMeeting={handleSaveMeeting}
              />
            )}

            {activePage === 'history' && (
              <HistoryView
                meetings={meetings}
                isCloudSynced={isCloudSynced}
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
                user={user}
                authLoading={authLoading}
                localUnsyncedCount={localUnsyncedCount}
                isSyncingLocal={isSyncingLocal}
                onSignIn={signInWithGoogle}
                onSignOut={signOutUser}
                onSyncLocalToCloud={handleSyncLocalToCloud}
                onUpdateSettings={handleUpdateSettings}
                onClearAllData={handleClearAllData}
              />
            )}

            <footer className="lg:hidden mt-8 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 text-center text-[11px] text-slate-500 dark:text-slate-400">
              <p className="font-semibold text-[#10213B] dark:text-slate-300">
                GRACIA | IHT AI – PLN IP UBP Grati
              </p>
              <p>Learning Prototype by Valiyo</p>
            </footer>
          </div>
        </main>
      </div>

      <MobileBottomNav
        activePage={activePage}
        onNavigate={handleSidebarNav}
        onOpenMenu={() => setMobileMenuOpen(true)}
      />
    </div>
  );
}
