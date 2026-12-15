import { BookOpen, FilePlus2, CheckCircle2, ShieldAlert, HelpCircle, Download } from 'lucide-react';

export function GuideView() {
  const sections = [
    {
      icon: FilePlus2,
      title: '01. Tiga Langkah Penyusunan Notulen',
      body: 'Buka menu Buat Notulen, lengkapi Informasi Rapat (opsional), lalu masukkan catatan melalui tempel teks, unggah dokumen (PDF, DOCX, TXT), atau Data Simulasi pelatihan. Tekan Analisis dengan GRACIA untuk mengekstrak notulen terstruktur.',
    },
    {
      icon: CheckCircle2,
      title: '02. Pemisahan Fakta, Keputusan, dan Usulan',
      body: 'GRACIA dilatih untuk tidak mencampuradukkan usulan dengan keputusan final. Item yang masih menunggu persetujuan pimpinan masuk ke kelompok Usulan Menunggu Persetujuan, lengkap dengan tombol Lihat Sumber untuk verifikasi kutipan asli.',
    },
    {
      icon: HelpCircle,
      title: '03. Klarifikasi & Pembaruan Analisis',
      body: 'Jika catatan awal tidak mencantumkan PIC atau deadline (misalnya tertulis "Perlu konfirmasi"), buka tab AI Clarification, tuliskan informasi yang sebenarnya, lalu tekan Perbarui Hasil Analisis. Item yang telah Anda lengkapi akan ditandai sebagai Hasil klarifikasi pengguna.',
    },
    {
      icon: Download,
      title: '04. Review, Edit, Simpan & Export',
      body: 'Anda dapat mengedit ringkasan eksekutif, notulen formal A-I, dan tabel Action Plan secara langsung sebelum mengunduh ke format PDF, Word (.docx), Excel (.xlsx), atau TXT. Gunakan tombol Simpan Riwayat untuk menyimpan data ke perangkat Anda tanpa duplikasi.',
    },
    {
      icon: ShieldAlert,
      title: '05. Keamanan Data & Verifikasi Manusia',
      body: 'Aplikasi prototipe pembelajaran IHT AI PLN IP UBP Grati ini menyimpan riwayat rapat pada penyimpanan lokal browser Anda. Hindari mengunggah rahasia dagang atau data pribadi sensitif, dan selalu tinjau draf hasil AI sebelum didistribusikan.',
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#0077B6]/10 text-[#0077B6] dark:text-[#00B4D8] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#10213B] dark:text-white">
              Panduan Penggunaan GRACIA
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Panduan praktis peserta In House Training Artificial Intelligence — PLN Indonesia Power UBP Grati.
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {sections.map((sec) => {
          const Icon = sec.icon;
          return (
            <section
              key={sec.title}
              className="rounded-2xl bg-white dark:bg-[#111E33] border border-slate-200/90 dark:border-slate-800 p-6 shadow-xs space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="w-4.5 h-4.5 text-[#0077B6] dark:text-[#00B4D8] shrink-0" />
                <h2 className="text-base font-bold text-[#10213B] dark:text-white">
                  {sec.title}
                </h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {sec.body}
              </p>
            </section>
          );
        })}
      </div>
    </div>
  );
}
