import type { Messages } from './types'

export const tr: Messages = {
  languageName: 'Türkçe',
  months: [
    'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz',
    'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara',
  ],
  dateTime: ({ day, month, year, time }) => `${day} ${month} ${year} ${time}`,

  noteCommandDescription: 'Bu oturuma not ekle',
  noteCommandHint: '<başlık>, alt satırlara metin',
  notesCommandDescription: 'Oturum notlarını göster veya not dilini değiştir',
  notesCommandHint: codes => `[lang ${codes}]`,

  noteUsage: 'Kullanım: /note <başlık>, alt satırlara metin',
  noteAdded: 'Not eklendi.',
  noteTooLong: limit => `Not kaydedilmedi: metin ${limit} karakteri aşıyor.`,
  saveFailed: 'Not deposuna yazılamadı. Lütfen yeniden deneyin.',
  notesUsage: 'Kullanım: /notes veya /notes lang <kod>',
  paneOpened: 'Notlar paneli açıldı.',
  paneUnavailable: 'Notlar paneli burada gösterilemiyor.',
  languageCurrent: (name, codes) =>
    `Not dili: ${name}. Değiştirmek için /notes lang <${codes}>.`,
  languageChanged: name => `Not dili ${name} olarak ayarlandı.`,
  languageUnknown: (code, codes) =>
    `Bilinmeyen dil "${code}". Seçenekler: ${codes}.`,

  paneTitle: 'Notlar',
  showAll: count => `Tümünü göster (${count})`,
  titlePlaceholder: 'Başlık',
  bodyPlaceholder: 'Not metni',
  save: 'Kaydet',
  delete: 'Sil',
  thisSession: count => (count === 0 ? 'Bu oturum' : `Bu oturum (${count})`),
  otherSessions: count => `Diğer oturumlar (${count})`,
  emptyTitle: 'Henüz not yok.',
  emptyHint: 'Yukarıdan ekleyin ya da /note yazın.',
  next: 'İleri',
  titleHint: 'Metni aşağıya yazın; yalnız başlık için oradaki Kaydet’e basın.',
  showMore: 'Devamını göster',
  showLess: 'Daralt',
  noteDeleted: 'Not silindi.',
  undo: 'Geri al',
  newer: 'Daha yeni',
  older: 'Daha eski',
  deleteBackups: count => `Yedekleri sil (${count})`,
  confirmDeleteBackups: 'Kalıcı silmek için tekrar basın',
}
