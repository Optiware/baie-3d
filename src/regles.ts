/**
 * Règles pures de placement, de bilans (électrique, thermique, mécanique),
 * de détection d'alertes et d'import/export JSON d'une baie 19 pouces.
 */

export type HauteurBaie = 12 | 24 | 42;

export interface Baie {
  hauteurU: HauteurBaie;
  wattsMax: number;
  kgMax: number;
}

export type TypeEquipement =
  | 'serveur'
  | 'commutateur'
  | 'brassage'
  | 'onduleur'
  | 'stockage';

export interface Equipement {
  id: string;
  nom: string;
  type: TypeEquipement;
  u: number;
  watts: number;
  kg: number;
  profondeurCm: number;
  /** Position du bas de l'équipement, U1 = 1 tout en bas de la baie. */
  position: number;
}

export type EquipementSansPosition = Omit<Equipement, 'position'>;

export interface Totaux {
  uOccupes: number;
  watts: number;
  kg: number;
  btuHeure: number;
}

export type NiveauAlerte = 'attention' | 'alerte';

export type CodeAlerte =
  | 'puissance_80'
  | 'puissance_max'
  | 'charge_max'
  | 'onduleur_haut'
  | 'lourd_haut';

export interface Alerte {
  code: CodeAlerte;
  niveau: NiveauAlerte;
  nomEquipement?: string;
}

export type ResultatImport =
  | { ok: true; baie: Baie; equipements: Equipement[] }
  | { ok: false; erreur: string };

const TYPES_VALIDES: readonly TypeEquipement[] = [
  'serveur',
  'commutateur',
  'brassage',
  'onduleur',
  'stockage',
];

const HAUTEURS_VALIDES: readonly HauteurBaie[] = [12, 24, 42];

export function uFin(position: number, hauteurEquipement: number): number {
  return position + hauteurEquipement - 1;
}

export function peutPlacer(
  baie: Baie,
  equipements: Equipement[],
  eq: Equipement | EquipementSansPosition,
  position: number,
): boolean {
  if (!Number.isInteger(position) || !Number.isInteger(eq.u) || eq.u < 1) {
    return false;
  }
  const debut = position;
  const fin = uFin(position, eq.u);
  if (debut < 1 || fin > baie.hauteurU) {
    return false;
  }

  for (const autre of equipements) {
    if (autre.id === eq.id) {
      continue;
    }
    const autreDebut = autre.position;
    const autreFin = uFin(autre.position, autre.u);
    if (debut <= autreFin && fin >= autreDebut) {
      return false;
    }
  }
  return true;
}

export function premierePlace(
  baie: Baie,
  equipements: Equipement[],
  eq: Equipement | EquipementSansPosition,
): number | null {
  const maxPos = baie.hauteurU - eq.u + 1;
  for (let pos = 1; pos <= maxPos; pos++) {
    if (peutPlacer(baie, equipements, eq, pos)) {
      return pos;
    }
  }
  return null;
}

export function totaux(equipements: Equipement[]): Totaux {
  let uOccupes = 0;
  let watts = 0;
  let kg = 0;

  for (const eq of equipements) {
    uOccupes += eq.u;
    watts += eq.watts;
    kg += eq.kg;
  }

  // Arrondi au dixième pour éviter les résidus flottants sur les masses
  const kgArrondi = Math.round(kg * 10) / 10;

  return {
    uOccupes,
    watts: Math.round(watts),
    kg: kgArrondi,
    btuHeure: Math.round(watts * 3.412),
  };
}

export function alertes(baie: Baie, equipements: Equipement[]): Alerte[] {
  const liste: Alerte[] = [];
  const bilan = totaux(equipements);

  if (bilan.watts > baie.wattsMax) {
    liste.push({ code: 'puissance_max', niveau: 'alerte' });
  } else if (bilan.watts > baie.wattsMax * 0.8) {
    liste.push({ code: 'puissance_80', niveau: 'attention' });
  }

  if (bilan.kg > baie.kgMax) {
    liste.push({ code: 'charge_max', niveau: 'alerte' });
  }

  const miHauteur = baie.hauteurU / 2;

  for (const eq of planMontage(equipements)) {
    const sommet = uFin(eq.position, eq.u);
    if (eq.type === 'onduleur' && sommet > miHauteur) {
      liste.push({
        code: 'onduleur_haut',
        niveau: 'alerte',
        nomEquipement: eq.nom,
      });
    } else if (eq.kg > 20 && sommet > miHauteur) {
      liste.push({
        code: 'lourd_haut',
        niveau: 'attention',
        nomEquipement: eq.nom,
      });
    }
  }

  return liste;
}

export function planMontage(equipements: Equipement[]): Equipement[] {
  return [...equipements].sort((a, b) => a.position - b.position);
}

export function exporter(baie: Baie, equipements: Equipement[]): string {
  return JSON.stringify(
    {
      baie,
      equipements: planMontage(equipements),
    },
    null,
    2,
  );
}

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estNombreFini(valeur: unknown): valeur is number {
  return typeof valeur === 'number' && Number.isFinite(valeur);
}

export function importer(texte: string): ResultatImport {
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    return { ok: false, erreur: 'JSON invalide : erreur de syntaxe.' };
  }

  if (!estObjet(brut)) {
    return { ok: false, erreur: 'Le fichier doit contenir un objet JSON.' };
  }

  if (!estObjet(brut.baie)) {
    return { ok: false, erreur: 'Champ "baie" manquant ou invalide.' };
  }

  const { hauteurU, wattsMax, kgMax } = brut.baie;
  if (!HAUTEURS_VALIDES.includes(hauteurU as HauteurBaie)) {
    return {
      ok: false,
      erreur: 'La hauteur de baie doit être 12, 24 ou 42 U.',
    };
  }
  if (!estNombreFini(wattsMax) || wattsMax <= 0) {
    return { ok: false, erreur: 'wattsMax doit être un nombre strictement positif.' };
  }
  if (!estNombreFini(kgMax) || kgMax <= 0) {
    return { ok: false, erreur: 'kgMax doit être un nombre strictement positif.' };
  }

  const baie: Baie = {
    hauteurU: hauteurU as HauteurBaie,
    wattsMax,
    kgMax,
  };

  if (!Array.isArray(brut.equipements)) {
    return { ok: false, erreur: 'Champ "equipements" manquant ou non tabulaire.' };
  }

  const equipements: Equipement[] = [];
  const idsVus = new Set<string>();

  for (let i = 0; i < brut.equipements.length; i++) {
    const item = brut.equipements[i];
    const prefixe = `Équipement #${i + 1}`;
    if (!estObjet(item)) {
      return { ok: false, erreur: `${prefixe} invalide.` };
    }

    if (typeof item.id !== 'string' || item.id.trim() === '') {
      return { ok: false, erreur: `${prefixe} : identifiant manquant.` };
    }
    if (idsVus.has(item.id)) {
      return { ok: false, erreur: `${prefixe} : identifiant "${item.id}" en doublon.` };
    }
    if (typeof item.nom !== 'string' || item.nom.trim() === '') {
      return { ok: false, erreur: `${prefixe} : nom manquant.` };
    }
    if (!TYPES_VALIDES.includes(item.type as TypeEquipement)) {
      return { ok: false, erreur: `${prefixe} : type "${String(item.type)}" inconnu.` };
    }
    if (!estNombreFini(item.u) || !Number.isInteger(item.u) || item.u < 1) {
      return { ok: false, erreur: `${prefixe} : hauteur U invalide.` };
    }
    if (!estNombreFini(item.watts) || item.watts < 0) {
      return { ok: false, erreur: `${prefixe} : puissance en watts invalide.` };
    }
    if (!estNombreFini(item.kg) || item.kg < 0) {
      return { ok: false, erreur: `${prefixe} : masse en kg invalide.` };
    }
    if (
      !estNombreFini(item.profondeurCm) ||
      item.profondeurCm < 10 ||
      item.profondeurCm > 120
    ) {
      return {
        ok: false,
        erreur: `${prefixe} : profondeur hors limites (10 à 120 cm).`,
      };
    }
    if (!estNombreFini(item.position) || !Number.isInteger(item.position)) {
      return { ok: false, erreur: `${prefixe} : position U invalide.` };
    }

    const eq: Equipement = {
      id: item.id.trim(),
      nom: item.nom.trim(),
      type: item.type as TypeEquipement,
      u: item.u,
      watts: item.watts,
      kg: item.kg,
      profondeurCm: item.profondeurCm,
      position: item.position,
    };

    if (!peutPlacer(baie, equipements, eq, eq.position)) {
      return {
        ok: false,
        erreur: `${prefixe} ("${eq.nom}") dépasse la baie ou chevauche un autre équipement en U${eq.position}.`,
      };
    }

    idsVus.add(eq.id);
    equipements.push(eq);
  }

  return { ok: true, baie, equipements };
}
