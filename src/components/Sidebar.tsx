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
} from 'lucide-react';
import type { NavPage } from '../types/gracia';
import { GraciaLogo } from './GraciaLogo';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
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
          className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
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
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left whitespace-nowrap ${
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

      {/* Theme Toggle & Footer */}
      <div className="px-4 py-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <span className="flex items-center gap-2">
            {theme === 'light' ? (
              <Sun className="w-4 h-4 text-[#F59E0B]" />
            ) : (
              <Moon className="w-4 h-4 text-[#00B4D8]" />
            )}
            <span>{theme === 'light' ? 'Mode Terang' : 'Mode Gelap'}</span>
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {theme === 'light' ? 'Ubah' : 'Ubah'}
          </span>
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
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[272px] max-w-[85vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
