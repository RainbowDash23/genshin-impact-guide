// ─────────────────────────────────────────────────────────────
//  components/quest/QuestCard.tsx
//  Tarjeta individual de misión sin controles interactivos anidados:
//  - Botón de apertura dentro del <h3> con pseudo-elemento estirado
//    (patrón Inclusive Components) para clic en toda la tarjeta.
//  - Botón independiente de completado (z-10, aria-pressed, ≥40px).
//  - Insignia opcional de región para resultados de búsqueda global.
// ─────────────────────────────────────────────────────────────
import { CheckCircle2, Circle, MapPin, ArrowUpRight, Lock } from 'lucide-react';
import type { Quest } from '../../types/quest';
import { hasQuestPrerequisites } from '../../lib/quest';

interface QuestCardProps {
  quest: Quest;
  color: string;
  completed: boolean;
  regionLabel?: string;
  onToggle: (id: number) => void;
  onOpen: (quest: Quest) => void;
}

export function QuestCard({
  quest,
  color,
  completed,
  regionLabel,
  onToggle,
  onOpen,
}: QuestCardProps) {
  const hasPrereq = hasQuestPrerequisites(quest);

  return (
    <article
      className={`group relative flex flex-col justify-between rounded-3xl border transition-all duration-300
                 ${
                   completed
                     ? 'bg-surface-sunken/70 border-border-subtle/80 opacity-90'
                     : 'bg-surface-raised/90 hover:bg-surface-raised border-border-subtle hover:-translate-y-1 shadow-sm hover:shadow-2xl'
                 }`}
      style={
        !completed
          ? {
              boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
            }
          : undefined
      }
    >
      {/* Resplandor superior en hover que responde al elemento de la región */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 -top-px h-px transition-opacity duration-300 opacity-0 group-hover:opacity-100 rounded-t-3xl pointer-events-none"
        style={{
          background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
        }}
      />

      {/* Contenido principal */}
      <div className="p-6 sm:p-7 flex-1 flex flex-col gap-3.5 text-left">
        {/* Cabecera: Región (en modo global) + Sub-zona + Prerrequisito + Toggle independiente */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {regionLabel && (
              <span
                className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-xl border"
                style={{
                  backgroundColor: color + '22',
                  color,
                  borderColor: color + '55',
                }}
              >
                {regionLabel}
              </span>
            )}

            <span
              className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xl border"
              style={{
                backgroundColor: color + '14',
                color,
                borderColor: color + '30',
              }}
            >
              {quest.zone}
            </span>

            {hasPrereq && (
              <span
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-fg-subtle px-2 py-0.5 rounded-lg bg-surface-sunken border border-border-subtle/60"
                title="Tiene requisitos previos"
              >
                <Lock size={10} aria-hidden="true" />
                Prerrequisito
              </span>
            )}
          </div>

          {/* Botón de toggle de completado accesible e independiente (no anidado) */}
          <button
            type="button"
            onClick={() => onToggle(quest.id)}
            aria-pressed={completed}
            aria-label={
              completed
                ? `Marcar ${quest.name} como pendiente`
                : `Marcar ${quest.name} como completada`
            }
            className="relative z-10 min-w-[40px] min-h-[40px] -mt-1.5 -mr-1.5 flex items-center justify-center rounded-xl transition-transform duration-200 hover:scale-110 active:scale-95 cursor-pointer flex-shrink-0"
            title={completed ? 'Marcar como pendiente' : 'Marcar como completada'}
          >
            {completed ? (
              <CheckCircle2 size={22} aria-hidden="true" style={{ color }} className="drop-shadow-sm" />
            ) : (
              <Circle
                size={22}
                aria-hidden="true"
                className="text-fg-subtle/70 group-hover:text-fg-subtle transition-colors"
              />
            )}
          </button>
        </div>

        {/* Título de la misión: único control estirado sobre toda la tarjeta */}
        <h3
          className={`font-display font-bold text-base sm:text-lg leading-snug transition-colors ${
            completed ? 'text-fg-subtle line-through decoration-fg-subtle/40' : 'text-fg'
          }`}
        >
          <button
            type="button"
            onClick={() => onOpen(quest)}
            className="text-left w-full cursor-pointer after:content-[''] after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-fg/80"
          >
            {quest.name}
          </button>
        </h3>

        {/* Ubicación en Teyvat */}
        <div className="flex items-center gap-1.5 text-fg-subtle text-xs mt-auto pt-1">
          <MapPin
            size={13}
            aria-hidden="true"
            className="flex-shrink-0"
            style={{ color: !completed ? color : undefined }}
          />
          <span className="truncate">{quest.location}</span>
        </div>
      </div>

      {/* Pie de tarjeta puramente visual (el botón estirado captura el clic) */}
      <div
        aria-hidden="true"
        className="px-6 sm:px-7 py-3.5 border-t border-border-subtle/70 bg-surface-sunken/40 flex items-center justify-between text-xs font-semibold rounded-b-3xl transition-colors group-hover:bg-surface-sunken/80"
      >
        <span className={completed ? 'text-fg-subtle' : 'text-fg-muted group-hover:text-fg'}>
          {completed ? 'Completada' : 'Ver guía detallada'}
        </span>
        <div className="flex items-center gap-1 text-fg-subtle group-hover:text-fg transition-colors">
          <span className="text-[11px] font-medium hidden sm:inline">Detalles</span>
          <ArrowUpRight
            size={14}
            className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </div>
      </div>
    </article>
  );
}
