// ─────────────────────────────────────────────────────────────
//  components/quest/QuestModal.tsx
//  Modal de detalle de misión accesible (WCAG 2.2 AA):
//  - Foco inicial al abrir en el botón cerrar.
//  - Focus trap real con Tab / Shift+Tab.
//  - Restauración del foco al disparador al cerrar.
//  - Cierre con Escape o clic fuera.
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef } from 'react';
import {
  X,
  MapPin,
  Map,
  Lock,
  ScrollText,
  CheckCircle2,
  Circle,
  Link2,
} from 'lucide-react';
import type { Quest } from '../../types/quest';

interface QuestModalProps {
  quest: Quest | null;
  color: string;
  regionName: string;
  completed: boolean;
  onToggle: (id: number) => void;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function QuestModal({
  quest,
  color,
  regionName,
  completed,
  onToggle,
  onClose,
}: QuestModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!quest) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    // Foco inicial sin desplazar el scroll de fondo
    closeBtnRef.current?.focus({ preventScroll: true });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      const trigger = previousFocusRef.current;
      if (trigger && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [quest, onClose]);

  if (!quest) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Cerrar detalles de la misión"
        onClick={onClose}
        className="fixed inset-0 bg-black/75 md:bg-black/70 md:backdrop-blur-sm cursor-default"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quest-modal-title"
        className="relative z-10 bg-surface-raised/98 md:bg-surface-raised/95 md:backdrop-blur-xl border border-border-subtle rounded-3xl
                   shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col transition-all"
        style={{
          boxShadow: `0 25px 60px -15px rgba(0, 0, 0, 0.4), 0 0 40px -10px ${color}20`,
          borderColor: color + '40',
        }}
      >
        {/* Cabecera del Códice */}
        <div className="sticky top-0 bg-surface-raised/98 md:bg-surface-raised/95 md:backdrop-blur-xl border-b border-border-subtle px-6 sm:px-8 py-5 flex items-start justify-between gap-4 z-10">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span
                className="text-[11px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full border"
                style={{
                  backgroundColor: color + '18',
                  color,
                  borderColor: color + '40',
                }}
              >
                {regionName}
              </span>
              {quest.chain && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-fg-subtle px-2 py-0.5 rounded-full bg-surface-sunken border border-border-subtle">
                  <Link2 size={11} aria-hidden="true" />
                  {quest.chain}
                </span>
              )}
              <span className="text-fg-subtle text-xs">· Bitácora de Aventura</span>
            </div>
            <h2
              id="quest-modal-title"
              className="font-display font-black text-xl sm:text-2xl text-fg leading-tight"
            >
              {quest.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalles de la misión"
              className="min-h-[40px] min-w-[40px] p-2 rounded-xl text-fg-subtle hover:text-fg hover:bg-surface-sunken border border-transparent hover:border-border-subtle transition-all cursor-pointer flex items-center justify-center gap-1 text-xs"
              title="Cerrar (Esc)"
            >
              <span
                aria-hidden="true"
                className="hidden sm:inline text-[10px] font-bold text-fg-subtle border border-border-subtle px-1.5 py-0.5 rounded"
              >
                ESC
              </span>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Cuerpo del Códice */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Tarjetas de Parámetros: Ubicación y Sub-zona */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-surface-sunken/80 border border-border-subtle rounded-2xl p-4 flex items-start gap-3">
              <div
                aria-hidden="true"
                className="p-2 rounded-xl"
                style={{ backgroundColor: color + '18', color }}
              >
                <MapPin size={16} />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold tracking-wider text-fg-subtle block mb-1">
                  Ubicación Inicial
                </span>
                <p className="text-fg font-semibold text-sm leading-snug">{quest.location}</p>
              </div>
            </div>

            <div className="bg-surface-sunken/80 border border-border-subtle rounded-2xl p-4 flex items-start gap-3">
              <div
                aria-hidden="true"
                className="p-2 rounded-xl"
                style={{ backgroundColor: color + '18', color }}
              >
                <Map size={16} />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold tracking-wider text-fg-subtle block mb-1">
                  Sub-zona de Teyvat
                </span>
                <p className="text-fg font-semibold text-sm leading-snug">{quest.zone}</p>
              </div>
            </div>
          </div>

          {/* Requisitos Previos */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-fg-subtle">
              <Lock size={14} aria-hidden="true" style={{ color }} />
              Requisitos Previos y Activación
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-surface-sunken/60 border border-border-subtle text-fg-muted text-sm leading-relaxed">
              {quest.requirements || 'No requiere misiones ni condiciones previas particulares.'}
            </div>
          </div>

          {/* Guía Paso a Paso / Detalles */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-fg-subtle">
              <ScrollText size={14} aria-hidden="true" style={{ color }} />
              Guía de Resolución y Objetivos
            </div>
            <div className="p-5 sm:p-6 rounded-2xl bg-surface-sunken/40 border border-border-subtle text-fg-muted text-sm leading-relaxed space-y-3 font-normal">
              <p>{quest.details}</p>
              {quest.steps && quest.steps.length > 0 && (
                <ol className="list-decimal list-inside space-y-1.5 pt-2 border-t border-border-subtle/60">
                  {quest.steps.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          {/* Botón de Acción Principal: Conmutar Estado */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onToggle(quest.id)}
              aria-pressed={completed}
              className={`w-full min-h-[52px] py-4 px-6 rounded-2xl font-bold text-sm sm:text-base border transition-all duration-300 flex items-center justify-center gap-3 cursor-pointer shadow-md ${
                completed
                  ? 'border-border-subtle text-fg bg-surface-sunken hover:bg-surface-sunken/80'
                  : 'text-fg font-black shadow-lg hover:scale-[1.01]'
              }`}
              style={
                !completed
                  ? {
                      backgroundColor: color + '22',
                      borderColor: color + '80',
                      boxShadow: `0 8px 24px -4px ${color}33`,
                    }
                  : undefined
              }
            >
              {completed ? (
                <>
                  <CheckCircle2 size={20} aria-hidden="true" style={{ color }} />
                  Misión Completada — Marcar como pendiente
                </>
              ) : (
                <>
                  <Circle size={20} aria-hidden="true" className="text-fg-subtle" />
                  Marcar Misión como Completada
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
