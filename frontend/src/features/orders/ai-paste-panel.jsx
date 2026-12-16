import { useState } from 'react';
import { CircleAlert, Copy, Info, Sparkles, TriangleAlert } from 'lucide-react';
import { json } from '@/services/queries.js';
import { Card, CardTitle } from '@/components/ui/card.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Field, Textarea } from '@/components/ui/field.jsx';
import { useToast } from '@/components/feedback/toast.jsx';
import { cn } from '@/lib/utils.js';

const MAX_RAW_TEXT_LENGTH = 4000;

/**
 * Menyalin teks ke clipboard. Memakai Clipboard API bila tersedia (butuh
 * HTTPS atau localhost); jika tidak, memakai cara lama lewat elemen sementara.
 */
async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const element = document.createElement('textarea');

  element.value = text;
  element.setAttribute('readonly', '');
  element.style.position = 'fixed';
  element.style.opacity = '0';
  document.body.appendChild(element);
  element.select();

  const isCopied = document.execCommand('copy');

  document.body.removeChild(element);

  if (!isCopied) {
    throw new Error('Penyalinan tidak didukung browser ini.');
  }
}

/** Gaya dan label tiap tingkat peringatan; label teks menyertai warna. */
const WARNING_STYLES = {
  error: { label: 'Perlu diperbaiki', icon: CircleAlert, className: 'bg-danger-bg text-danger-text' },
  warning: { label: 'Perlu dicek', icon: TriangleAlert, className: 'bg-warning-bg text-warning-text' },
  info: { label: 'Info', icon: Info, className: 'bg-info-bg text-info-text' },
};

function ConfirmationMessageBox({ message, onChange }) {
  const notify = useToast();

  const handleCopy = async () => {
    try {
      await copyTextToClipboard(message);
      notify('Pesan konfirmasi disalin. Tinggal tempel ke WhatsApp.');
    } catch {
      notify('Gagal menyalin. Blok teksnya lalu salin manual.', 'error');
    }
  };

  return (
    <div className="mt-5 border-t border-border pt-4">
      <Field
        label="Draf pesan konfirmasi untuk customer"
        hint="Dibuat AI dan belum dikirim ke siapa pun. Periksa sapaan, ukuran, dan tanggal; jika Anda mengubah isi form, ubah juga pesan ini. Pesan tidak disimpan."
      >
        <Textarea rows={7} value={message} onChange={(event) => onChange(event.target.value)} />
      </Field>
      <div className="mt-3 flex justify-end">
        <Button type="button" variant="secondary" onClick={handleCopy} disabled={!message.trim()}>
          <Copy aria-hidden="true" size={18} /> Salin pesan
        </Button>
      </div>
    </div>
  );
}

function WarningList({ warnings }) {
  if (warnings.length === 0) {
    return <p role="status" className="rounded-[10px] bg-success-bg px-3 py-2 text-sm text-success-text">Tidak ada masalah yang terdeteksi. Tetap periksa isi form sebelum menyimpan.</p>;
  }

  return (
    <ul className="space-y-2" aria-label="Hasil pemeriksaan">
      {warnings.map((warning, index) => {
        const { label, icon: Icon, className } = WARNING_STYLES[warning.level] ?? WARNING_STYLES.info;

        return (
          <li key={`${warning.field}-${index}`} className={cn('flex items-start gap-2 rounded-[10px] px-3 py-2 text-sm', className)}>
            <Icon aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
            <p><strong>{label}:</strong> {warning.message}</p>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Panel untuk menempel chat mentah customer dan menyusunnya dengan AI.
 *
 * @param {object} props
 * @param {(draft: object) => object[]} props.onApply Mengisi form dengan draf,
 *   mengembalikan peringatan tambahan dari sisi form (misalnya pelanggan belum terdaftar).
 */
export function AiPastePanel({ onApply }) {
  const notify = useToast();
  const [rawText, setRawText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [warnings, setWarnings] = useState(null);
  const [confirmationMessage, setConfirmationMessage] = useState(null);

  const handleParse = async () => {
    setIsLoading(true);

    try {
      const response = await json('POST', '/orders/parse', { raw_text: rawText });
      const { draft, warnings: serverWarnings, confirmation_message: message } = response.data;
      const formWarnings = onApply(draft);

      setWarnings([...formWarnings, ...serverWarnings]);
      setConfirmationMessage(message ?? null);
      notify('Chat berhasil disusun. Mohon periksa hasilnya sebelum menyimpan.');
    } catch (error) {
      if (error.status === 401) window.dispatchEvent(new Event('auth:expired'));
      notify(error.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const isEmpty = !rawText.trim();

  return (
    <Card>
      <CardTitle>Isi otomatis dari chat customer</CardTitle>
      <Field
        label="Tempel chat pesanan"
        hint={`AI akan menyusun isi form di bawah. Hasilnya belum disimpan dan bisa Anda ubah. Maksimal ${MAX_RAW_TEXT_LENGTH} karakter.`}
      >
        <Textarea
          rows={6}
          maxLength={MAX_RAW_TEXT_LENGTH}
          value={rawText}
          onChange={(event) => setRawText(event.target.value)}
          placeholder="Contoh: Halo min, saya Budi mau pesan lemari baju custom. Tinggi 220 cm, lebar 150 cm ..."
        />
      </Field>
      <div className="mt-3 flex justify-end">
        <Button type="button" onClick={handleParse} disabled={isLoading || isEmpty}>
          <Sparkles aria-hidden="true" size={18} /> {isLoading ? 'Menyusun…' : 'Susun dengan AI'}
        </Button>
      </div>

      {warnings && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold">Hasil pemeriksaan</p>
          <WarningList warnings={warnings} />
        </div>
      )}

      {confirmationMessage !== null && (
        <ConfirmationMessageBox message={confirmationMessage} onChange={setConfirmationMessage} />
      )}
    </Card>
  );
}
