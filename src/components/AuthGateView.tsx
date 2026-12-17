import { ShieldAlert, LogIn, Loader2, Sun, Moon, Lock } from 'lucide-react';
import { GraciaLogo } from './GraciaLogo';

interface AuthGateViewProps {
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  accessDenied: boolean;
  rejectedEmail: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignIn: () => void;
}

export function AuthGateView({
  authReady,
  authLoading,
  authError,
  accessDenied,
  rejectedEmail,
  theme,
  onToggleTheme,
  onSignIn,
}: AuthGateViewProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC] dark:bg-[#0B1424] text-[#10213B] dark:text-slate-100 transition-colors duration-200 px-4 py-6">
      <div className="max-w-md w-full mx-auto flex justify-end mb-4">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[#111E33] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-xs"
        >
          {theme === 'light' ? (
            <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4 text-[#F5B942]" />
          )}
        </button>
      </div>

      <main className="flex-1 flex items-center justify-center">
        <section className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex justify-center">
            <GraciaLogo />
          </div>

          {!authReady ? (
            <div className="py-6 text-center space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#0077B6] dark:text-[#00B4D8] mx-auto" />
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Memeriksa sesi otorisasi akun...
              </p>
            </div>
          ) : (
            <>
              <div className="text-center space-y-2">
                <div className="w-11 h-11 rounded-2xl bg-[#0077B6]/10 dark:bg-[#00B4D8]/15 text-[#0077B6] dark:text-[#00B4D8] flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <h1 className="text-xl font-bold text-[#10213B] dark:text-white">
                  Akses Terbatas — GRACIA
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Aplikasi ini hanya dapat digunakan oleh akun Google terverifikasi yang terdaftar dalam daftar akses.
                </p>
              </div>

              {(accessDenied || authError) && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 px-4 py-3.5 text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-start gap-2.5"
                >
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <p className="font-semibold">
                      {accessDenied ? 'Akses Ditolak. Hubungi Administrator.' : authError}
                    </p>
                    {accessDenied && rejectedEmail && (
                      <p className="text-xs text-red-600/90 dark:text-red-300/80 break-all">
                        Email: {rejectedEmail}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] disabled:opacity-60 transition-colors shadow-xs"
              >
                {authLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi Akun...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>{accessDenied ? 'Masuk dengan Akun Lain' : 'Masuk dengan Google'}</span>
                  </>
                )}
              </button>
            </>
          )}
        </section>
      </main>

      <footer className="max-w-md w-full mx-auto pt-6 text-center text-[11px] text-slate-500 dark:text-slate-400">
        <p className="font-semibold text-[#10213B] dark:text-slate-300">
          GRACIA | IHT AI – PLN IP UBP Grati
        </p>
        <p>Learning Prototype by Valiyo</p>
      </footer>
    </div>
  );
}
