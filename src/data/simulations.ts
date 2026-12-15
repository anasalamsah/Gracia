import type { MeetingMetadata } from '../types/gracia';

export interface SimulationCase {
  id: string;
  label: string;
  shortDesc: string;
  metadata: MeetingMetadata;
  notes: string;
}

export const SIMULATION_CASES: SimulationCase[] = [
  {
    id: 'sim-laporan-bulanan',
    label: 'Contoh 1 — Rapat Koordinasi Laporan Bulanan',
    shortDesc: 'Pelaporan lintas divisi, tugas tanpa deadline, dan usulan perpanjangan waktu.',
    metadata: {
      title: 'Rapat Koordinasi Laporan Bulanan',
      date: '2026-12-09',
      time: '09:00 WIB',
      location: 'Ruang Rapat Utama UBP Grati',
      division: 'Lintas Divisi',
      leader: 'Perlu konfirmasi',
      notetaker: 'Perlu konfirmasi',
      participants: 'Rani, Bima, Tim Pelaporan',
      agenda: 'Evaluasi progres penyusunan laporan bulanan dan identifikasi kendala rekap.',
    },
    notes: `N1. Rapat 9 Desember. Laporan bulanan sudah 80% selesai. Tenggat awal 10 Desember.

N2. Dua rekap belum diterima. Rani diminta menghubungi PIC. Tenggat tugas Rani belum ditetapkan.

N3. Bima memeriksa bagian yang sudah lengkap pada 9 Desember.

N4. Tim mengusulkan tambahan satu hari kerja. Keputusan pimpinan masih ditunggu.`,
  },
  {
    id: 'sim-program-csr',
    label: 'Contoh 2 — Rapat Program CSR',
    shortDesc: 'Rencana pelatihan digital, usulan anggaran Rp15 juta, dan PIC yang belum ditentukan.',
    metadata: {
      title: 'Rapat Program CSR — Pelatihan Digital',
      date: '2026-12-15',
      time: '10:00 WIB',
      location: 'Ruang Rapat CSR & Humas UBP Grati',
      division: 'CSR',
      leader: 'Perlu konfirmasi',
      notetaker: 'Perlu konfirmasi',
      participants: 'Tim CSR, Dita, Tim Humas',
      agenda: 'Perencanaan kegiatan pelatihan digital untuk masyarakat sekitar unit.',
    },
    notes: `N1. Tim CSR merencanakan kegiatan pelatihan digital untuk 50 peserta pada 20 Desember 2026.

N2. Anggaran yang diusulkan sebesar Rp15 juta dan masih menunggu persetujuan.

N3. Dita ditugaskan menyusun proposal paling lambat 16 Desember 2026.

N4. Tim Humas diminta menyiapkan dokumentasi. PIC individu belum ditentukan.`,
  },
  {
    id: 'sim-koordinasi-logistik',
    label: 'Contoh 3 — Rapat Koordinasi Logistik',
    shortDesc: 'Verifikasi 12 permintaan barang, dokumen belum lengkap, dan usulan pengadaan.',
    metadata: {
      title: 'Rapat Koordinasi Logistik',
      date: '2026-12-15',
      time: '13:30 WIB',
      location: 'Ruang Rapat Gudang & Logistik UBP Grati',
      division: 'Logistik',
      leader: 'Perlu konfirmasi',
      notetaker: 'Perlu konfirmasi',
      participants: 'Tim Logistik, Andi, Perwakilan Divisi',
      agenda: 'Review kelengkapan dokumen permintaan barang dan rencana pengadaan.',
    },
    notes: `N1. Terdapat 12 permintaan barang dari lima divisi.

N2. Delapan permintaan telah memiliki dokumen lengkap dan empat lainnya belum lengkap.

N3. Andi ditugaskan melakukan verifikasi dokumen paling lambat 18 Desember 2026.

N4. Pengadaan tambahan masih berupa usulan dan belum mendapatkan persetujuan.`,
  },
];
