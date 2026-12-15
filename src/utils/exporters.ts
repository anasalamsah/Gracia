import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import * as XLSX from 'xlsx';
import type { SavedMeeting } from '../types/gracia';

const AI_DRAFT_NOTICE = 'Draf hasil pengolahan AI — memerlukan verifikasi.';

function safeFileSlug(title: string): string {
  const base = (title || 'notulen-rapat-gracia')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'notulen-rapat-gracia';
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildExecutiveSummaryPlainText(meeting: SavedMeeting): string {
  const { metadata, analysis } = meeting;
  return [
    `EXECUTIVE SUMMARY — ${metadata.title || 'Rapat Koordinasi'}`,
    `Tanggal: ${metadata.date || 'Perlu konfirmasi'} | Divisi: ${metadata.division || 'Lintas Divisi'}`,
    '',
    `Ringkasan:`,
    analysis.executiveSummary,
    '',
    `Tujuan Rapat:`,
    analysis.meetingObjective,
    '',
    `Poin Pembahasan Utama:`,
    ...analysis.keyDiscussionPoints.map((p, idx) => `${idx + 1}. ${p}`),
    '',
    `Statistik Rapat:`,
    `- Keputusan: ${analysis.decisions.length}`,
    `- Usulan Menunggu Persetujuan: ${analysis.proposals.length}`,
    `- Tindak Lanjut: ${analysis.actionItems.length}`,
    `- Perlu Konfirmasi: ${analysis.clarifications.length}`,
    '',
    AI_DRAFT_NOTICE,
  ].join('\n');
}

export function buildMinutesPlainText(meeting: SavedMeeting): string {
  const { metadata, analysis } = meeting;
  const m = analysis.minutes;
  return [
    `NOTULEN RAPAT — ${metadata.title || 'Rapat Koordinasi'}`,
    `PLN Indonesia Power UBP Grati`,
    `${AI_DRAFT_NOTICE}`,
    '============================================================',
    '',
    'A. IDENTITAS RAPAT',
    m.identitasRapat,
    '',
    'B. AGENDA RAPAT',
    m.agendaRapat,
    '',
    'C. DAFTAR PESERTA',
    m.daftarPeserta,
    '',
    'D. POKOK PEMBAHASAN',
    m.pokokPembahasan,
    '',
    'E. PERMASALAHAN',
    m.permasalahan,
    '',
    'F. KEPUTUSAN RAPAT',
    m.keputusanRapat,
    '',
    'G. USULAN YANG MENUNGGU PERSETUJUAN',
    m.usulanMenunggu,
    '',
    'H. TINDAK LANJUT',
    m.tindakLanjut,
    '',
    'I. PENUTUP',
    m.penutup,
    '',
    '============================================================',
    'TABEL ACTION PLAN',
    ...analysis.actionItems.map(
      (item, idx) =>
        `${idx + 1}. ${item.task} | PIC: ${item.pic} | Divisi: ${item.division} | Deadline: ${item.deadline} | Status: ${item.status} | Sumber: ${item.sourceRef}`
    ),
    '',
    AI_DRAFT_NOTICE,
  ].join('\n');
}

export function exportAsTxt(meeting: SavedMeeting): void {
  const content = buildMinutesPlainText(meeting);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${safeFileSlug(meeting.metadata.title)}.txt`);
}

export function exportAsExcel(meeting: SavedMeeting): void {
  const wb = XLSX.utils.book_new();

  const actionRows = meeting.analysis.actionItems.map((item, index) => ({
    No: index + 1,
    'Tindak Lanjut': item.task,
    PIC: item.pic,
    Divisi: item.division,
    Deadline: item.deadline,
    Status: item.status,
    'Referensi Sumber': item.sourceRef,
    Catatan: item.notes || '-',
  }));

  const wsActions = XLSX.utils.json_to_sheet(
    actionRows.length > 0
      ? actionRows
      : [
          {
            No: 1,
            'Tindak Lanjut': 'Belum ada tindak lanjut teridentifikasi',
            PIC: '-',
            Divisi: '-',
            Deadline: '-',
            Status: 'Perlu konfirmasi',
            'Referensi Sumber': '-',
            Catatan: AI_DRAFT_NOTICE,
          },
        ]
  );

  wsActions['!cols'] = [
    { wch: 5 },
    { wch: 42 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 16 },
    { wch: 30 },
  ];

  XLSX.utils.book_append_sheet(wb, wsActions, 'Action Plan');

  const metaRows = [
    { Field: 'Judul Rapat', Value: meeting.metadata.title || 'Perlu konfirmasi' },
    { Field: 'Tanggal', Value: meeting.metadata.date || 'Perlu konfirmasi' },
    { Field: 'Waktu', Value: meeting.metadata.time || 'Perlu konfirmasi' },
    { Field: 'Lokasi', Value: meeting.metadata.location || 'Perlu konfirmasi' },
    { Field: 'Divisi', Value: meeting.metadata.division || 'Lintas Divisi' },
    { Field: 'Pemimpin Rapat', Value: meeting.metadata.leader || 'Perlu konfirmasi' },
    { Field: 'Notulis', Value: meeting.metadata.notetaker || 'Perlu konfirmasi' },
    { Field: 'Keterangan', Value: AI_DRAFT_NOTICE },
  ];
  const wsMeta = XLSX.utils.json_to_sheet(metaRows);
  wsMeta['!cols'] = [{ wch: 22 }, { wch: 56 }];
  XLSX.utils.book_append_sheet(wb, wsMeta, 'Identitas Rapat');

  XLSX.writeFile(wb, `${safeFileSlug(meeting.metadata.title)}-action-plan.xlsx`);
}

export function exportAsPdf(meeting: SavedMeeting): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;

  // Header Banner
  doc.setFillColor(16, 33, 59); // #10213B
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('GRACIA — Notulen & Action Plan Rapat', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(0, 180, 216); // #00B4D8
  doc.text('PLN Indonesia Power UBP Grati · AI-Powered Meeting Intelligence', margin, 18);

  doc.setTextColor(245, 185, 66); // #F5B942
  doc.setFontSize(8);
  doc.text(AI_DRAFT_NOTICE, margin, 24);

  let y = 36;
  doc.setTextColor(16, 33, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  const titleLines = doc.splitTextToSize(meeting.metadata.title || 'Notulen Rapat Koordinasi', pageWidth - margin * 2);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 6 + 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Tanggal: ${meeting.metadata.date || 'Perlu konfirmasi'}  |  Waktu: ${meeting.metadata.time || 'Perlu konfirmasi'}  |  Divisi: ${meeting.metadata.division || 'Lintas Divisi'}`,
    margin,
    y
  );
  y += 6;

  // Metadata Table
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [30, 41, 59] },
    headStyles: { fillColor: [0, 119, 182], textColor: 255, fontStyle: 'bold' },
    head: [['Informasi Rapat', 'Detail']],
    body: [
      ['Lokasi', meeting.metadata.location || 'Perlu konfirmasi'],
      ['Pemimpin Rapat', meeting.metadata.leader || 'Perlu konfirmasi'],
      ['Notulis', meeting.metadata.notetaker || 'Perlu konfirmasi'],
      ['Peserta', meeting.metadata.participants || 'Perlu konfirmasi'],
      ['Agenda', meeting.metadata.agenda || meeting.analysis.minutes.agendaRapat || 'Perlu konfirmasi'],
    ],
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = ((doc as any).lastAutoTable?.finalY ?? y + 30) + 8;

  // Executive Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(16, 33, 59);
  doc.text('Ringkasan Eksekutif', margin, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(meeting.analysis.executiveSummary, pageWidth - margin * 2);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 4.5 + 6;

  // Formal Minutes Table
  const m = meeting.analysis.minutes;
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 3, textColor: [30, 41, 59] },
    headStyles: { fillColor: [16, 33, 59], textColor: 255, fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 48, fontStyle: 'bold' } },
    head: [['Bagian Notulen', 'Uraian']],
    body: [
      ['A. Identitas Rapat', m.identitasRapat],
      ['B. Agenda Rapat', m.agendaRapat],
      ['C. Daftar Peserta', m.daftarPeserta],
      ['D. Pokok Pembahasan', m.pokokPembahasan],
      ['E. Permasalahan', m.permasalahan],
      ['F. Keputusan Rapat', m.keputusanRapat],
      ['G. Usulan Menunggu Persetujuan', m.usulanMenunggu],
      ['H. Tindak Lanjut', m.tindakLanjut],
      ['I. Penutup', m.penutup],
    ],
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = ((doc as any).lastAutoTable?.finalY ?? y + 40) + 8;
  if (y > pageHeight - 45) {
    doc.addPage();
    y = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(16, 33, 59);
  doc.text('Rencana Tindak Lanjut (Action Plan)', margin, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 41, 59] },
    headStyles: { fillColor: [0, 119, 182], textColor: 255, fontStyle: 'bold' },
    head: [['No', 'Tindak Lanjut', 'PIC', 'Divisi', 'Deadline', 'Status', 'Sumber']],
    body:
      meeting.analysis.actionItems.length > 0
        ? meeting.analysis.actionItems.map((item, i) => [
            String(i + 1),
            item.task,
            item.pic,
            item.division,
            item.deadline,
            item.status,
            item.sourceRef,
          ])
        : [['1', 'Tidak ada tindak lanjut teridentifikasi', '-', '-', '-', 'Perlu konfirmasi', '-']],
  });

  // Page numbers & draft footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(AI_DRAFT_NOTICE, margin, pageHeight - 10);
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - margin, pageHeight - 10, {
      align: 'right',
    });
  }

  doc.save(`${safeFileSlug(meeting.metadata.title)}.pdf`);
}

export async function exportAsDocx(meeting: SavedMeeting): Promise<void> {
  const { metadata, analysis } = meeting;
  const m = analysis.minutes;

  const cellBorder = {
    top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  };

  const makeCell = (text: string, bold = false, bg?: string) =>
    new TableCell({
      borders: cellBorder,
      shading: bg ? { type: ShadingType.CLEAR, color: 'auto', fill: bg } : undefined,
      children: [
        new Paragraph({
          children: [
            new TextRun({
              text: text || '-',
              bold,
              color: bg === '10213B' || bg === '0077B6' ? 'FFFFFF' : '1E293B',
              size: 20,
              font: 'Calibri',
            }),
          ],
        }),
      ],
    });

  const infoRows = [
    ['Judul Rapat', metadata.title || 'Perlu konfirmasi'],
    ['Tanggal / Waktu', `${metadata.date || 'Perlu konfirmasi'} · ${metadata.time || 'Perlu konfirmasi'}`],
    ['Lokasi', metadata.location || 'Perlu konfirmasi'],
    ['Divisi', metadata.division || 'Lintas Divisi'],
    ['Pemimpin Rapat', metadata.leader || 'Perlu konfirmasi'],
    ['Notulis', metadata.notetaker || 'Perlu konfirmasi'],
    ['Daftar Peserta', metadata.participants || 'Perlu konfirmasi'],
  ];

  const infoTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: infoRows.map(
      ([label, val]) =>
        new TableRow({
          children: [makeCell(label, true, 'F1F5F9'), makeCell(val)],
        })
    ),
  });

  const minutesSections: Array<[string, string]> = [
    ['A. Identitas Rapat', m.identitasRapat],
    ['B. Agenda Rapat', m.agendaRapat],
    ['C. Daftar Peserta', m.daftarPeserta],
    ['D. Pokok Pembahasan', m.pokokPembahasan],
    ['E. Permasalahan', m.permasalahan],
    ['F. Keputusan Rapat', m.keputusanRapat],
    ['G. Usulan yang Menunggu Persetujuan', m.usulanMenunggu],
    ['H. Tindak Lanjut', m.tindakLanjut],
    ['I. Penutup', m.penutup],
  ];

  const actionHeader = new TableRow({
    tableHeader: true,
    children: [
      makeCell('No', true, '10213B'),
      makeCell('Tindak Lanjut', true, '10213B'),
      makeCell('PIC', true, '10213B'),
      makeCell('Divisi', true, '10213B'),
      makeCell('Deadline', true, '10213B'),
      makeCell('Status', true, '10213B'),
      makeCell('Sumber', true, '10213B'),
    ],
  });

  const actionBodyRows =
    analysis.actionItems.length > 0
      ? analysis.actionItems.map(
          (item, idx) =>
            new TableRow({
              children: [
                makeCell(String(idx + 1)),
                makeCell(item.task),
                makeCell(item.pic),
                makeCell(item.division),
                makeCell(item.deadline),
                makeCell(item.status),
                makeCell(item.sourceRef),
              ],
            })
        )
      : [
          new TableRow({
            children: [
              makeCell('1'),
              makeCell('Belum ada tindak lanjut'),
              makeCell('-'),
              makeCell('-'),
              makeCell('-'),
              makeCell('Perlu konfirmasi'),
              makeCell('-'),
            ],
          }),
        ];

  const actionTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [actionHeader, ...actionBodyRows],
  });

  const doc = new Document({
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'GRACIA · PLN Indonesia Power UBP Grati',
                    size: 18,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `${AI_DRAFT_NOTICE}  |  Halaman `,
                    size: 18,
                    color: '64748B',
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 18,
                    color: '64748B',
                  }),
                  new TextRun({
                    text: ' dari ',
                    size: 18,
                    color: '64748B',
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 18,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            children: [
              new TextRun({
                text: metadata.title || 'Notulen Rapat Koordinasi',
                bold: true,
                color: '10213B',
                size: 32,
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: AI_DRAFT_NOTICE,
                italics: true,
                color: 'B45309',
                size: 20,
              }),
            ],
          }),
          infoTable,
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 300, after: 120 },
            children: [
              new TextRun({ text: 'Executive Summary', bold: true, color: '0077B6', size: 26 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [new TextRun({ text: analysis.executiveSummary, size: 22 })],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 240, after: 120 },
            children: [
              new TextRun({ text: 'Notulen Resmi Rapat', bold: true, color: '0077B6', size: 26 }),
            ],
          }),
          ...minutesSections.flatMap(([heading, body]) => [
            new Paragraph({
              spacing: { before: 160, after: 60 },
              children: [new TextRun({ text: heading, bold: true, color: '10213B', size: 22 })],
            }),
            new Paragraph({
              spacing: { after: 100 },
              children: [new TextRun({ text: body || 'Perlu konfirmasi', size: 21 })],
            }),
          ]),
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 300, after: 120 },
            children: [
              new TextRun({
                text: 'Rencana Tindak Lanjut (Action Plan)',
                bold: true,
                color: '0077B6',
                size: 26,
              }),
            ],
          }),
          actionTable,
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `${safeFileSlug(metadata.title)}.docx`);
}
