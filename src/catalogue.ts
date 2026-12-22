/**
 * Catalogue de 8 équipements 19 pouces génériques et configuration initiale.
 */

import { Baie, Equipement, TypeEquipement } from './regles';

export interface ModeleCatalogue {
  code: string;
  nomFr: string;
  nomEn: string;
  type: TypeEquipement;
  u: number;
  watts: number;
  kg: number;
  profondeurCm: number;
}

export const CATALOGUE: readonly ModeleCatalogue[] = [
  {
    code: 'brassage-24',
    nomFr: 'Panneau de brassage 24 ports',
    nomEn: '24-port patch panel',
    type: 'brassage',
    u: 1,
    watts: 0,
    kg: 1.8,
    profondeurCm: 14,
  },
  {
    code: 'commutateur-24-poe',
    nomFr: 'Commutateur 24 ports PoE',
    nomEn: '24-port PoE switch',
    type: 'commutateur',
    u: 1,
    watts: 190,
    kg: 4.4,
    profondeurCm: 34,
  },
  {
    code: 'commutateur-10g',
    nomFr: 'Commutateur coeur 10 GbE',
    nomEn: '10 GbE core switch',
    type: 'commutateur',
    u: 1,
    watts: 135,
    kg: 5.2,
    profondeurCm: 42,
  },
  {
    code: 'serveur-1u',
    nomFr: 'Serveur applicatif 1U',
    nomEn: '1U application server',
    type: 'serveur',
    u: 1,
    watts: 320,
    kg: 14.5,
    profondeurCm: 66,
  },
  {
    code: 'serveur-2u',
    nomFr: 'Serveur virtualisation 2U',
    nomEn: '2U virtualization server',
    type: 'serveur',
    u: 2,
    watts: 540,
    kg: 24.0,
    profondeurCm: 74,
  },
  {
    code: 'stockage-2u',
    nomFr: 'Baie de stockage 12 disques 2U',
    nomEn: '2U 12-bay storage array',
    type: 'stockage',
    u: 2,
    watts: 280,
    kg: 26.5,
    profondeurCm: 62,
  },
  {
    code: 'stockage-4u',
    nomFr: 'Serveur de sauvegarde 24 disques 4U',
    nomEn: '4U 24-bay backup server',
    type: 'stockage',
    u: 4,
    watts: 460,
    kg: 38.0,
    profondeurCm: 78,
  },
  {
    code: 'onduleur-2u',
    nomFr: 'Onduleur ligne interactive 2200 VA',
    nomEn: '2200 VA line-interactive UPS',
    type: 'onduleur',
    u: 2,
    watts: 75,
    kg: 29.0,
    profondeurCm: 56,
  },
];

export const BAIE_EXEMPLE: Baie = {
  hauteurU: 24,
  wattsMax: 2500,
  kgMax: 350,
};

export const EQUIPEMENTS_EXEMPLE: Equipement[] = [
  {
    id: 'ex-ups-1',
    nom: 'Onduleur 2200 VA',
    type: 'onduleur',
    u: 2,
    watts: 75,
    kg: 29,
    profondeurCm: 56,
    position: 1,
  },
  {
    id: 'ex-san-1',
    nom: 'Baie stockage SAN-01',
    type: 'stockage',
    u: 2,
    watts: 280,
    kg: 26.5,
    profondeurCm: 62,
    position: 4,
  },
  {
    id: 'ex-hv-1',
    nom: 'Hyperviseur HV-01',
    type: 'serveur',
    u: 2,
    watts: 540,
    kg: 24,
    profondeurCm: 74,
    position: 7,
  },
  {
    id: 'ex-app-1',
    nom: 'Serveur Web-01',
    type: 'serveur',
    u: 1,
    watts: 320,
    kg: 14.5,
    profondeurCm: 66,
    position: 10,
  },
  {
    id: 'ex-sw-1',
    nom: 'Commutateur Coeur-10G',
    type: 'commutateur',
    u: 1,
    watts: 135,
    kg: 5.2,
    profondeurCm: 42,
    position: 21,
  },
  {
    id: 'ex-sw-2',
    nom: 'Commutateur Acces-PoE',
    type: 'commutateur',
    u: 1,
    watts: 190,
    kg: 4.4,
    profondeurCm: 34,
    position: 22,
  },
  {
    id: 'ex-patch-1',
    nom: 'Brassage Salle A',
    type: 'brassage',
    u: 1,
    watts: 0,
    kg: 1.8,
    profondeurCm: 14,
    position: 24,
  },
];
