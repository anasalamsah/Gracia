import {
  LayoutDashboard,
  FilePlus2,
  History,
  CheckSquare,
  BookOpen,
  Settings,
  Sun,
  Moon,
  X,
  Menu,
  LogIn,
  LogOut,
  Cloud,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { NavPage } from '../types/gracia';
import { GraciaLogo } from './GraciaLogo';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'create', label: 'Buat Notulen', icon: FilePlus2 },
  { id: 'history', label: 'Riwayat Rapat', icon: History },
  { id: 'tracker', label: 'Action Tracker', icon: CheckSquare },
  { id: 'guide', label: 'Panduan Penggunaan', icon: BookOpen },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export function Sidebar({
  activePage,
  onNavigate,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: SidebarProps) {
  const handleNav = (id: NavPage) => {
    onNavigate(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0F1C31] border-r border-slate-200/80 dark:border-slate-800/90">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <GraciaLogo />
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Navigasi Utama" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left whitespace-nowrap ${
                isActive
                  ? 'bg-[#10213B] text-white dark:bg-[#0077B6] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-slate-800/70 hover:text-[#10213B] dark:hover:text-white'
              }`}
            >
              <Icon
                className={`w-4.5 h-4.5 shrink-0 ${
                  isActive ? 'text-[#00B4D8] dark:text-white' : 'text-slate-400 dark:text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Cloud Account, Theme Toggle & Footer */}
      <div className="px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-slate-100 dark:border-slate-800 space-y-2.5">
        {user ? (
          <div className="rounded-xl bg-[#0077B6]/8 dark:bg-[#00B4D8]/10 border border-[#0077B6]/20 dark:border-[#00B4D8]/25 p-2.5 space-y-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Foto profil'}
                  className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#0077B6] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {(user.displayName || user.email || 'G').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#10213B] dark:text-white truncate">
                  {user.displayName || 'Pengguna GRACIA'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                  <Cloud className="w-3 h-3 text-[#0077B6] dark:text-[#00B4D8] shrink-0" />
                  <span className="truncate">{user.email}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              disabled={authLoading}
              className="w-full min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authLoading}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] disabled:opacity-60 transition-colors shadow-xs"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>{authLoading ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <span className="flex items-center gap-2">
            {theme === 'light' ? (
              <Sun className="w-4 h-4 text-[#F59E0B]" />
            ) : (
              <Moon className="w-4 h-4 text-[#00B4D8]" />
            )}
            <span>{theme === 'light' ? 'Mode Terang' : 'Mode Gelap'}</span>
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Ubah</span>
        </button>

        <div className="px-1 pt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          <p className="font-semibold text-[#10213B] dark:text-slate-200">
            GRACIA | IHT AI – PLN IP UBP Grati
          </p>
          <p>Learning Prototype by Valiyo</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[280px] max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

interface MobileBottomNavProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  onOpenMenu: () => void;
}

export function MobileBottomNav({
  activePage,
  onNavigate,
  onOpenMenu,
}: MobileBottomNavProps) {
  const tabs: Array<{
    id: NavPage;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
    { id: 'create', label: 'Buat', icon: FilePlus2 },
    { id: 'history', label: 'Riwayat', icon: History },
    { id: 'tracker', label: 'Tracker', icon: CheckSquare },
  ];

  const isMenuPageActive = activePage === 'guide' || activePage === 'settings';

  return (
    <nav
      aria-label="Navigasi Cepat Mobile"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#0F1C31]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-5 h-[60px] items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activePage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
                isActive
                  ? 'text-[#0077B6] dark:text-[#00B4D8] font-semibold'
                  : 'text-slate-500 dark:text-slate-400 font-medium'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-tight tracking-tight">{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Menu lainnya"
          className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
            isMenuPageActive
              ? 'text-[#0077B6] dark:text-[#00B4D8] font-semibold'
              : 'text-slate-500 dark:text-slate-400 font-medium'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[11px] leading-tight tracking-tight">Menu</span>
        </button>
      </div>
    </nav>
  );
}
