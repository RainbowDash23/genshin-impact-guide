// ─────────────────────────────────────────────────────────────
//  components/ui/ProgressBackupControls.tsx
//  Controles discretos y accesibles para exportar e importar el
//  progreso de misiones en JSON con validación estricta.
// ─────────────────────────────────────────────────────────────
import { useRef, useState } from 'react';
import { Download, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  MAX_IMPORT_BYTES,
  parseProgressBackup,
  serializeProgressBackup,
} from '../../lib/progressPortability';

interface ProgressBackupControlsProps {
  completedIds: number[];
  validQuestIds: ReadonlySet<number>;
  accentColor: string;
  onImport: (ids: number[]) => void;
}

type FeedbackState = {
  kind: 'success' | 'error';
  message: string;
} | null;

export function ProgressBackupControls({
  completedIds,
  validQuestIds,
  accentColor,
  onImport,
}: ProgressBackupControlsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const handleExport = () => {
    try {
      const json = serializeProgressBackup(completedIds);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const dateStamp = new Date().toISOString().slice(0, 10);

      const link = document.createElement('a');
      link.href = url;
      link.download = `genshin-quest-guide-${dateStamp}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setFeedback({
        kind: 'success',
        message: `Respaldo exportado (${completedIds.length} ${
          completedIds.length === 1 ? 'misión' : 'misiones'
        }).`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        message: 'No se pudo generar el archivo de respaldo.',
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Permite volver a seleccionar el mismo archivo tras corregir un error
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_IMPORT_BYTES) {
      setFeedback({
        kind: 'error',
        message: 'El archivo excede el tamaño máximo permitido (100 KB).',
      });
      return;
    }

    try {
      const rawText = await file.text();
      const result = parseProgressBackup(rawText, validQuestIds);
      if (!result.ok) {
        setFeedback({ kind: 'error', message: result.error });
        return;
      }

      onImport(result.ids);
      const ignoredNote =
        result.ignoredCount > 0
          ? ` (${result.ignoredCount} entradas no válidas ignoradas)`
          : '';
      setFeedback({
        kind: 'success',
        message: `Progreso restaurado: ${result.ids.length} ${
          result.ids.length === 1 ? 'misión' : 'misiones'
        }${ignoredNote}.`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        message: 'No se pudo leer el archivo seleccionado.',
      });
    }
  };

  return (
    <div className="flex flex-col items-center md:items-end gap-2">
      <div className="flex flex-wrap items-center justify-center md:justify-end gap-2">
        <button
          type="button"
          onClick={handleExport}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-border-subtle bg-surface-sunken/80 hover:bg-surface-sunken text-xs font-semibold text-fg flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Download size={14} aria-hidden="true" style={{ color: accentColor }} />
          Exportar JSON
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-border-subtle bg-surface-sunken/80 hover:bg-surface-sunken text-xs font-semibold text-fg flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Upload size={14} aria-hidden="true" style={{ color: accentColor }} />
          Importar JSON
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          aria-label="Seleccionar archivo JSON de respaldo de progreso"
          className="sr-only"
        />
      </div>

      {feedback && (
        <p
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          aria-live={feedback.kind === 'error' ? 'assertive' : 'polite'}
          className={`text-xs font-medium flex items-center gap-1.5 ${
            feedback.kind === 'error' ? 'text-red-500' : 'text-fg-muted'
          }`}
        >
          {feedback.kind === 'error' ? (
            <AlertCircle size={13} aria-hidden="true" className="flex-shrink-0" />
          ) : (
            <CheckCircle2
              size={13}
              aria-hidden="true"
              className="flex-shrink-0"
              style={{ color: accentColor }}
            />
          )}
          <span>{feedback.message}</span>
        </p>
      )}
    </div>
  );
}
