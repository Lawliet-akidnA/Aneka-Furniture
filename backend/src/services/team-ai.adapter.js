/**
 * Penerjemah hasil layanan AI tim ke format draf pesanan aplikasi.
 *
 * Layanan tim AI mengembalikan satu produk dengan ukuran dan target
 * pengiriman berupa teks bebas. Modul ini memecahnya menjadi angka
 * (panjang/lebar/tinggi) dan tanggal YYYY-MM-DD, serta mencatat setiap
 * hasil tafsiran sebagai catatan agar admin bisa memeriksanya.
 *
 * Semua fungsi di sini murni (tanpa akses jaringan atau database).
 */

const MONTH_NUMBERS = Object.freeze({
  januari: 1, jan: 1,
  februari: 2, feb: 2,
  maret: 3, mar: 3,
  april: 4, apr: 4,
  mei: 5,
  juni: 6, jun: 6,
  juli: 7, jul: 7,
  agustus: 8, agu: 8, agt: 8, ags: 8, agst: 8,
  september: 9, sep: 9, sept: 9,
  oktober: 10, okt: 10,
  november: 11, nov: 11,
  desember: 12, des: 12,
});

const NUMBER = '(\\d+(?:[.,]\\d+)?)';
const UNIT = '(mm|cm|meter|m)?';

/**
 * Pola ukuran berlabel. Label satu huruf (p/l/t) hanya dikenali sebagai
 * kata utuh yang langsung diikuti angka.
 */
const LABELED_DIMENSION_PATTERNS = Object.freeze([
  {
    field: 'height_cm',
    pattern: new RegExp(`\\b(?:tinggi|tgg|tg|t)\\b\\s*[:=]?\\s*${NUMBER}\\s*${UNIT}`, 'i'),
  },
  {
    field: 'width_cm',
    pattern: new RegExp(`\\b(?:lebar|lbr|l)\\b\\s*[:=]?\\s*${NUMBER}\\s*${UNIT}`, 'i'),
  },
  {
    field: 'length_cm',
    pattern: new RegExp(`\\b(?:panjang|pjg|p|dalam|kedalaman|depth)\\b\\s*[:=]?\\s*${NUMBER}\\s*${UNIT}`, 'i'),
  },
]);

const UNLABELED_TRIPLE_PATTERN = new RegExp(
  `${NUMBER}\\s*[x×*]\\s*${NUMBER}\\s*[x×*]\\s*${NUMBER}\\s*${UNIT}`,
  'i',
);

/**
 * Mengubah teks angka (boleh berkoma desimal) menjadi sentimeter.
 */
function toCentimeters(numberText, unit) {
  const value = Number(numberText.replace(',', '.'));
  const normalizedUnit = (unit ?? 'cm').toLowerCase();

  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }

  const centimeters =
    normalizedUnit === 'mm' ? value / 10
      : normalizedUnit === 'm' || normalizedUnit === 'meter' ? value * 100
        : value;

  // Dibulatkan agar tidak muncul sisa pecahan desimal (2,2 m -> 220 cm).
  return Math.round(centimeters * 100) / 100;
}

/**
 * Memecah teks ukuran menjadi panjang, lebar, dan tinggi (cm).
 *
 * @param {unknown} sizeText Contoh: "tinggi 220 cm, lebar 150 cm, dalam 60 cm".
 * @returns {{ dimensions: object, notes: string[] }}
 */
export function parseDimensions(sizeText) {
  const dimensions = { length_cm: null, width_cm: null, height_cm: null };
  const notes = [];

  if (typeof sizeText !== 'string' || !sizeText.trim()) {
    return { dimensions, notes };
  }

  for (const { field, pattern } of LABELED_DIMENSION_PATTERNS) {
    const match = sizeText.match(pattern);

    if (match) {
      dimensions[field] = toCentimeters(match[1], match[2]);
    }
  }

  const hasLabeledValue = Object.values(dimensions).some((value) => value !== null);

  if (!hasLabeledValue) {
    const triple = sizeText.match(UNLABELED_TRIPLE_PATTERN);

    if (triple) {
      dimensions.length_cm = toCentimeters(triple[1], triple[4]);
      dimensions.width_cm = toCentimeters(triple[2], triple[4]);
      dimensions.height_cm = toCentimeters(triple[3], triple[4]);

      notes.push(
        `Ukuran "${sizeText.trim()}" tidak berlabel; diasumsikan urutan panjang × lebar × tinggi. Mohon dicek.`,
      );
    }
  }

  return { dimensions, notes };
}

/**
 * Membuat tanggal YYYY-MM-DD yang valid, atau null jika tanggal tidak ada.
 */
function toIsoDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));

  const isSameDate =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;

  return isSameDate ? date.toISOString().slice(0, 10) : null;
}

/**
 * Menambah jumlah hari pada tanggal YYYY-MM-DD.
 */
function addDays(isoDate, days) {
  const [year, month, day] = isoDate.split('-').map(Number);

  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

/**
 * Menggeser bulan dengan tetap memakai nomor hari yang diminta.
 */
function toIsoDateInMonthOffset(todayIso, monthOffset, day) {
  const [year, month] = todayIso.split('-').map(Number);
  const totalMonths = year * 12 + (month - 1) + monthOffset;

  return toIsoDate(Math.floor(totalMonths / 12), (totalMonths % 12) + 1, day);
}

/**
 * Menafsirkan target pengiriman berupa teks menjadi tanggal.
 *
 * Mendukung antara lain: "2026-12-25", "25/12/2026", "tanggal 25 bulan depan",
 * "25 Desember", "25 des 2026", "besok", "lusa", "2 minggu lagi".
 *
 * @param {unknown} dateText
 * @param {string} todayIso Tanggal hari ini (YYYY-MM-DD, zona waktu toko).
 * @returns {string|null} Tanggal YYYY-MM-DD, atau null jika tidak terbaca.
 */
export function parseTargetDate(dateText, todayIso) {
  if (typeof dateText !== 'string' || !dateText.trim()) {
    return null;
  }

  const text = dateText.toLowerCase().replace(/[,.]/g, ' ').replace(/\s+/g, ' ').trim();
  const [todayYear, todayMonth] = todayIso.split('-').map(Number);

  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (isoMatch) {
    return toIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  const slashMatch = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);

  if (slashMatch) {
    return toIsoDate(Number(slashMatch[3]), Number(slashMatch[2]), Number(slashMatch[1]));
  }

  if (/\bbesok\b/.test(text)) return addDays(todayIso, 1);
  if (/\blusa\b/.test(text)) return addDays(todayIso, 2);

  const relativeMatch = text.match(/\b(\d{1,3}) (hari|minggu|bulan) (?:lagi|ke ?depan|dari sekarang)\b/);

  if (relativeMatch) {
    const amount = Number(relativeMatch[1]);

    if (relativeMatch[2] === 'hari') return addDays(todayIso, amount);
    if (relativeMatch[2] === 'minggu') return addDays(todayIso, amount * 7);

    return toIsoDateInMonthOffset(todayIso, amount, Number(todayIso.slice(8, 10)));
  }

  const nextMonthMatch = text.match(/\b(\d{1,2}) bulan (depan|selanjutnya|ini)\b/);

  if (nextMonthMatch) {
    const monthOffset = nextMonthMatch[2] === 'ini' ? 0 : 1;

    return toIsoDateInMonthOffset(todayIso, monthOffset, Number(nextMonthMatch[1]));
  }

  const namedMonthMatch = text.match(/\b(\d{1,2}) ([a-z]+)(?: (\d{4}))?\b/);

  if (namedMonthMatch && MONTH_NUMBERS[namedMonthMatch[2]]) {
    const day = Number(namedMonthMatch[1]);
    const month = MONTH_NUMBERS[namedMonthMatch[2]];

    if (namedMonthMatch[3]) {
      return toIsoDate(Number(namedMonthMatch[3]), month, day);
    }

    const thisYear = toIsoDate(todayYear, month, day);

    if (thisYear && thisYear < todayIso) {
      return toIsoDate(todayYear + 1, month, day);
    }

    return thisYear;
  }

  const dayOnlyMatch = text.match(/^(?:tanggal|tgl) (\d{1,2})$/);

  if (dayOnlyMatch) {
    return toIsoDate(todayYear, todayMonth, Number(dayOnlyMatch[1]));
  }

  return null;
}

/**
 * Menormalisasi teks opsional menjadi string atau null.
 */
function toText(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const text = value.trim();

  return text || null;
}

/**
 * Menormalisasi nominal DP (angka atau string angka) menjadi number atau null.
 */
function toAmount(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    return Number(value.trim());
  }

  return null;
}

/**
 * Huruf pertama menjadi kapital agar rapi di form.
 */
function capitalizeFirst(text) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/**
 * Menyusun deskripsi bahan dari bahan dan warna/finishing.
 */
function buildMaterialDescription(material, finishing) {
  const parts = [];

  if (material) parts.push(capitalizeFirst(material));
  if (finishing) parts.push(`finishing/warna: ${finishing}`);

  return parts.length > 0 ? parts.join('; ') : null;
}

/**
 * Menerjemahkan hasil layanan AI tim ke format mentah yang dipahami
 * pemeriksa draf (order-parser.service.js).
 *
 * @param {object} teamResult JSON dari layanan AI tim.
 * @param {{ date: string }} today Tanggal hari ini di zona waktu toko.
 */
export function mapTeamResult(teamResult, today) {
  const uncertainPoints = [];

  const productName = toText(teamResult.nama_produk);
  const sizeText = toText(teamResult.ukuran);
  const dateText = toText(teamResult.target_pengiriman);

  const { dimensions, notes: dimensionNotes } = parseDimensions(sizeText);
  const hasAllDimensions = Object.values(dimensions).every((value) => value !== null);

  uncertainPoints.push(...dimensionNotes);

  const targetDate = parseTargetDate(dateText, today.date);

  if (dateText && targetDate && targetDate !== dateText) {
    uncertainPoints.push(
      `Target pengiriman "${dateText}" diterjemahkan menjadi ${targetDate}. Mohon dicek.`,
    );
  } else if (dateText && !targetDate) {
    uncertainPoints.push(
      `Target pengiriman "${dateText}" tidak bisa diubah menjadi tanggal. Isi manual.`,
    );
  }

  const items = productName
    ? [
        {
          product_name: capitalizeFirst(productName),
          quantity: null,
          ...dimensions,
          material_description: buildMaterialDescription(
            toText(teamResult.bahan),
            toText(teamResult.warna_finishing),
          ),
          product_description: capitalizeFirst(toText(teamResult.catatan_khusus)),
          reference_notes:
            sizeText && !hasAllDimensions ? `Ukuran dari chat: ${sizeText}` : null,
        },
      ]
    : [];

  return {
    customer_name: toText(teamResult.nama_pelanggan),
    target_delivery_date: targetDate,
    dp_amount: toAmount(teamResult.nominal_dp),
    notes: null,
    confirmation_message: toText(teamResult.draf_pesan_konfirmasi),
    uncertain_points: uncertainPoints,
    items,
  };
}
