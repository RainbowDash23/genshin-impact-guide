export type Element = 'anemo' | 'geo' | 'electro' | 'dendro' | 'hydro' | 'pyro' | 'cryo';

export interface Quest {
  id: number;
  name: string;
  zone: string;
  location: string;
  requirements: string;
  details: string;
  /** Metadato explícito opcional para indicar si tiene requisitos previos. */
  hasPrerequisites?: boolean;
  /** Nombre opcional de la cadena de misiones a la que pertenece. */
  chain?: string;
  /** IDs opcionales de misiones previas dentro del catálogo. */
  prerequisiteIds?: number[];
  /** Pasos resumidos opcionales para guías estructuradas. */
  steps?: string[];
}

export interface Region {
  id: string;
  name: string;
  description: string;
  element: Element;
  color: string;
  accentColor: string;
  emblem: string;
  zones: string[];
  quests: Quest[];
}
