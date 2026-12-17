import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { isQuotaExceededError, getFirestoreUpgradeUrl } from '../utils/firestoreErrors';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('GRACIA ErrorBoundary:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const quotaHit = isQuotaExceededError(this.state.error);
    const message = quotaHit
      ? 'Kuota harian Firestore untuk proyek ini telah tercapai dan akan direset pada tengah malam waktu Pasifik.'
      : 'Terjadi kendala pada sesi aplikasi atau koneksi database cloud. Anda dapat memuat ulang halaman untuk memulihkan aplikasi.';

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F8FC] dark:bg-[#0B1424] px-4 py-8">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200 dark:border-slate-800 p-6 shadow-md space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[#10213B] dark:text-white">
            Terjadi Kendala Aplikasi
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {message}
          </p>
          {quotaHit && (
            <p className="text-xs text-slate-500 dark:text-slate-400 break-all">
              Detail paket & kuota: {getFirestoreUpgradeUrl()}
            </p>
          )}
          <button
            type="button"
            onClick={this.handleReset}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0077B6] hover:bg-[#005F94] transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Muat Ulang Aplikasi
          </button>
        </div>
      </div>
    );
  }
}
