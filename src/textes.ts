import { CodeAlerte, TypeEquipement } from './regles';

export type Langue = 'fr' | 'en';

export interface Dictionnaire {
  sousTitre: string;
  titre: string;
  annuler: string;
  imprimer: string;
  exporter: string;
  importer: string;
  reinitialiser: string;
  reglagesBaie: string;
  hauteurBaie: string;
  puissanceMax: string;
  chargeMax: string;
  catalogue: string;
  ajouter: string;
  baiePleine: string;
  vue3d: string;
  vueFace: string;
  vueArriere: string;
  vueTroisQuarts: string;
  modeChaleur: string;
  aide3d: string;
  webglAbsent: string;
  jauges: string;
  occupationU: string;
  puissance: string;
  charge: string;
  dissipation: string;
  alertesTitre: string;
  aucuneAlerte: string;
  badgeOk: string;
  badgeAttention: string;
  badgeAlerte: string;
  selectionTitre: string;
  aucuneSelection: string;
  champNom: string;
  champWatts: string;
  champKg: string;
  positionActuelle: string;
  profondeur: string;
  monter: string;
  descendre: string;
  retirer: string;
  listeClavierTitre: string;
  colPosition: string;
  colNom: string;
  colType: string;
  colDimensions: string;
  colPuissance: string;
  colMasse: string;
  colActions: string;
  baieVide: string;
  planImpressionTitre: string;
  erreurImportTitre: string;
  erreurHauteurReduite: string;
  types: Record<TypeEquipement, string>;
  messageAlerte: (code: CodeAlerte, nom?: string) => string;
}

export const TEXTES: Record<Langue, Dictionnaire> = {
  fr: {
    sousTitre: 'IMPLANTATION SALLE SERVEUR 19 POUCES',
    titre: 'Baie 3D',
    annuler: 'Annuler',
    imprimer: 'Imprimer le plan',
    exporter: 'Exporter JSON',
    importer: 'Importer JSON',
    reinitialiser: 'Exemple',
    reglagesBaie: 'PARAMÈTRES DE LA BAIE',
    hauteurBaie: 'Hauteur (U)',
    puissanceMax: 'Puissance max (W)',
    chargeMax: 'Charge max (kg)',
    catalogue: 'CATALOGUE ÉQUIPEMENTS',
    ajouter: 'Ajouter',
    baiePleine: 'Aucun emplacement libre pour cette hauteur.',
    vue3d: 'VISUALISATION EN VOLUME (ÉCHELLE RÉELLE)',
    vueFace: 'Face',
    vueArriere: 'Arrière',
    vueTroisQuarts: 'Trois quarts',
    modeChaleur: 'Chaleur W/U',
    aide3d: 'Glisser un équipement verticalement pour changer de U. Orbiter avec le clic ailleurs.',
    webglAbsent: 'WebGL est indisponible sur cet appareil. Utilisez la liste accessible ci-dessous pour préparer toute la baie.',
    jauges: 'BILANS ÉLECTRIQUE & MÉCANIQUE',
    occupationU: 'Occupation',
    puissance: 'Puissance',
    charge: 'Masse totale',
    dissipation: 'Dissipation thermique',
    alertesTitre: 'CONTRÔLES DE SÉCURITÉ',
    aucuneAlerte: 'Répartition conforme aux seuils.',
    badgeOk: 'CONFORME',
    badgeAttention: 'ATTENTION',
    badgeAlerte: 'ALERTE',
    selectionTitre: 'FICHE ÉQUIPEMENT',
    aucuneSelection: 'Cliquez sur un équipement en 3D ou dans la liste pour le modifier.',
    champNom: 'Étiquette',
    champWatts: 'Consommation (W)',
    champKg: 'Masse (kg)',
    positionActuelle: 'Emplacement',
    profondeur: 'Profondeur',
    monter: 'Monter +1U',
    descendre: 'Descendre -1U',
    retirer: 'Retirer',
    listeClavierTitre: 'PLAN DE MONTAGE & PILOTAGE CLAVIER (DU BAS VERS LE HAUT)',
    colPosition: 'Position',
    colNom: 'Équipement',
    colType: 'Type',
    colDimensions: 'Format',
    colPuissance: 'Watts',
    colMasse: 'Masse',
    colActions: 'Actions',
    baieVide: 'Aucun équipement monté dans la baie.',
    planImpressionTitre: 'Plan de montage en baie 19 pouces',
    erreurImportTitre: 'Import refusé :',
    erreurHauteurReduite: 'Retirez ou descendez les équipements situés au-dessus de cette hauteur avant de réduire la baie.',
    types: {
      serveur: 'Serveur',
      commutateur: 'Commutateur',
      brassage: 'Brassage',
      onduleur: 'Onduleur',
      stockage: 'Stockage',
    },
    messageAlerte: (code, nom) => {
      switch (code) {
        case 'puissance_80':
          return 'Puissance supérieure à 80 % de la capacité électrique.';
        case 'puissance_max':
          return 'Dépassement de la puissance électrique maximale.';
        case 'charge_max':
          return 'Dépassement de la charge mécanique maximale autorisée.';
        case 'onduleur_haut':
          return `Onduleur "${nom ?? ''}" placé au-dessus de la moitié basse.`;
        case 'lourd_haut':
          return `"${nom ?? ''}" (> 20 kg) placé au-dessus de la mi-hauteur.`;
      }
    },
  },
  en: {
    sousTitre: '19-INCH SERVER RACK PLANNER',
    titre: 'Rack 3D',
    annuler: 'Undo',
    imprimer: 'Print sheet',
    exporter: 'Export JSON',
    importer: 'Import JSON',
    reinitialiser: 'Sample',
    reglagesBaie: 'RACK SETTINGS',
    hauteurBaie: 'Height (U)',
    puissanceMax: 'Max power (W)',
    chargeMax: 'Max load (kg)',
    catalogue: 'EQUIPMENT CATALOG',
    ajouter: 'Add',
    baiePleine: 'No free slot big enough for this unit.',
    vue3d: 'SCALE 3D VIEW (TRUE DEPTH)',
    vueFace: 'Front',
    vueArriere: 'Rear',
    vueTroisQuarts: '3/4 view',
    modeChaleur: 'Thermal W/U',
    aide3d: 'Drag a unit vertically to move it across U slots. Orbit by dragging empty space.',
    webglAbsent: 'WebGL is unavailable on this device. Use the keyboard-accessible list below to configure the entire rack.',
    jauges: 'POWER & MECHANICAL TOTALS',
    occupationU: 'Used space',
    puissance: 'Power draw',
    charge: 'Total weight',
    dissipation: 'Heat output',
    alertesTitre: 'SAFETY CHECKS',
    aucuneAlerte: 'Layout meets all safety thresholds.',
    badgeOk: 'OK',
    badgeAttention: 'WARNING',
    badgeAlerte: 'ALERT',
    selectionTitre: 'SELECTED UNIT',
    aucuneSelection: 'Select a unit in 3D or in the list below to edit its properties.',
    champNom: 'Label',
    champWatts: 'Power (W)',
    champKg: 'Weight (kg)',
    positionActuelle: 'Slot',
    profondeur: 'Depth',
    monter: 'Move up +1U',
    descendre: 'Move down -1U',
    retirer: 'Remove',
    listeClavierTitre: 'MOUNTING SCHEDULE & KEYBOARD CONTROL (BOTTOM TO TOP)',
    colPosition: 'Slot',
    colNom: 'Equipment',
    colType: 'Type',
    colDimensions: 'Size',
    colPuissance: 'Watts',
    colMasse: 'Weight',
    colActions: 'Actions',
    baieVide: 'No equipment mounted in the rack.',
    planImpressionTitre: '19-inch Rack Mounting Schedule',
    erreurImportTitre: 'Import failed:',
    erreurHauteurReduite: 'Move down or remove units located above the target height before shrinking the rack.',
    types: {
      serveur: 'Server',
      commutateur: 'Switch',
      brassage: 'Patch panel',
      onduleur: 'UPS',
      stockage: 'Storage',
    },
    messageAlerte: (code, nom) => {
      switch (code) {
        case 'puissance_80':
          return 'Power consumption exceeds 80% of maximum capacity.';
        case 'puissance_max':
          return 'Maximum power capacity exceeded.';
        case 'charge_max':
          return 'Maximum mechanical weight capacity exceeded.';
        case 'onduleur_haut':
          return `UPS "${nom ?? ''}" extends above the lower half of the rack.`;
        case 'lourd_haut':
          return `"${nom ?? ''}" (> 20 kg) extends above rack mid-height.`;
      }
    },
  },
};
