# Genshin Quest Guide

Guía interactiva y bitácora de **misiones de mundo** de Genshin Impact para las **6 regiones disponibles de Teyvat** (Mondstadt, Liyue, Inazuma, Sumeru, Fontaine y Natlan). Construida con React 19, TypeScript, Vite y Tailwind CSS v4.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)

---

## Funcionalidades

- **6 regiones de Teyvat y 84 misiones de mundo** (IDs estables `101`–`612`) con ubicación, requisitos y guía de resolución.
- **Búsqueda en español y alcance global multi-región**: ignora tildes/diacríticos, busca en título, sub-zona, ubicación, requisitos y detalles, y permite alternar entre la región activa y las 6 regiones a la vez.
- **Deep-linking en URL**: comparte o navega con `?region=...&scope=...&quest=...&status=...&zone=...&q=...` respetando Atrás/Adelante del navegador (`popstate`).
- **Progreso persistente y portable**: guardado automático en `localStorage` detrás de `ProgressStorageAdapter` (listo para conectar una API/Postgres en el futuro), sincronización entre pestañas, reinicio de región con confirmación y deshacer, y **Exportar / Importar progreso en JSON** validado.
- **Rendimiento móvil y fondos fluidos**: `<picture>` con fondos **AVIF** (7–21 KB en móvil, 23–51 KB en escritorio) y fallback **WebP**, precarga bajo demanda respetando `saveData`/conexiones lentas, degradado inmediato y transiciones compuestas en GPU.
- **Accesibilidad WCAG 2.2 AA**: contraste verificado ≥ 4.5:1 en tema claro y oscuro en las 6 regiones, tarjetas sin controles interactivos anidados, gestión completa de foco (focus trap + restauración) en el modal y soporte de `prefers-reduced-motion`.

---

## Scripts

```bash
pnpm dev        # Servidor de desarrollo local
pnpm typecheck  # Verificación estricta de TypeScript (app + node)
pnpm lint       # ESLint (TypeScript + React Hooks + jsx-a11y)
pnpm test:run   # Suite automatizada con Vitest (incluye auditoría WCAG AA)
pnpm build      # Verificación de tipos y build de producción
pnpm preview    # Vista previa local del build de producción
```

---

## Arquitectura del Proyecto

```text
src/
├── assets/
│   ├── backgrounds/          ← Fondos desktop 1600px (AVIF + WebP fallback)
│   │   └── mobile/           ← Fondos ligeros móvil 800px (AVIF + WebP fallback)
│   ├── regions/              ← Emblemas 144×144 WebP
│   └── index.ts              ← Imports centralizados y resolución de variantes
├── components/
│   ├── layout/               ← Background, Header, HeroSection, Footer
│   ├── quest/                ← QuestCard, QuestModal
│   └── ui/                   ← RegionNav, RegionShowcase, FilterBar, ThemeToggle,
│                                AnimatedCounter, ProgressBackupControls
├── data/regions/             ← Catálogo modular por nación (mondstadt..natlan)
├── hooks/                    ← useQuestFilter, useQuestProgress, useTheme,
│                                useProgressivePagination, useAnimatedCounter
├── lib/
│   ├── backgroundPreloader.ts← Detección AVIF, carga bajo demanda y ahorro de datos
│   ├── color.ts              ← Motor WCAG 2.2 AA (luminancia relativa y contraste)
│   ├── progressStorage.ts    ← Interfaz ProgressStorageAdapter + adaptador localStorage
│   ├── progressPortability.ts← Serialización y validación estricta de respaldos JSON
│   ├── quest.ts              ← Detección de prerrequisitos
│   └── urlState.ts           ← Sincronización segura de parámetros URL + popstate
├── types/                    ← Interfaces TypeScript (Quest, Region, Theme)
└── App.tsx                   ← Orquestación principal
```

---

*Proyecto personal — los datos de misiones son de elaboración propia basados en Genshin Impact de HoYoverse.*
