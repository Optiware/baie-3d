import { describe, expect, it } from 'vitest';
import {
  alertes,
  Baie,
  Equipement,
  exporter,
  importer,
  peutPlacer,
  planMontage,
  premierePlace,
  totaux,
} from '../src/regles';

const baie24: Baie = {
  hauteurU: 24,
  wattsMax: 1000,
  kgMax: 200,
};

function creerEquipement(partiel: Partial<Equipement> = {}): Equipement {
  return {
    id: partiel.id ?? 'eq-1',
    nom: partiel.nom ?? 'Serveur test',
    type: partiel.type ?? 'serveur',
    u: partiel.u ?? 2,
    watts: partiel.watts ?? 300,
    kg: partiel.kg ?? 15,
    profondeurCm: partiel.profondeurCm ?? 65,
    position: partiel.position ?? 1,
  };
}

describe('peutPlacer', () => {
  it('accepte un emplacement libre dans les bornes de la baie', () => {
    const eq = creerEquipement({ u: 2 });
    expect(peutPlacer(baie24, [], eq, 1)).toBe(true);
    expect(peutPlacer(baie24, [], eq, 23)).toBe(true);
  });

  it('refuse une position inférieure à U1 ou qui dépasse le sommet', () => {
    const eq = creerEquipement({ u: 2 });
    expect(peutPlacer(baie24, [], eq, 0)).toBe(false);
    expect(peutPlacer(baie24, [], eq, -2)).toBe(false);
    expect(peutPlacer(baie24, [], eq, 24)).toBe(false);
  });

  it('refuse un chevauchement partiel ou total avec un autre équipement', () => {
    const existant = creerEquipement({ id: 'a', u: 2, position: 5 }); // occupe U5 et U6
    const nouveau = creerEquipement({ id: 'b', u: 2 });

    expect(peutPlacer(baie24, [existant], nouveau, 4)).toBe(false); // U4-U5 touche U5
    expect(peutPlacer(baie24, [existant], nouveau, 5)).toBe(false);
    expect(peutPlacer(baie24, [existant], nouveau, 6)).toBe(false); // U6-U7 touche U6
    expect(peutPlacer(baie24, [existant], nouveau, 7)).toBe(true);
  });

  it('ignore la propre position actuelle de l’équipement lors de son déplacement', () => {
    const existant = creerEquipement({ id: 'meme-id', u: 2, position: 5 });
    expect(peutPlacer(baie24, [existant], existant, 6)).toBe(true);
  });
});

describe('premierePlace', () => {
  it('trouve U1 dans une baie vide', () => {
    const eq = creerEquipement({ u: 2 });
    expect(premierePlace(baie24, [], eq)).toBe(1);
  });

  it('saute un interstice de 1U trop étroit pour un équipement de 2U', () => {
    const e1 = creerEquipement({ id: 'e1', u: 1, position: 1 });
    const e2 = creerEquipement({ id: 'e2', u: 2, position: 3 }); // laisse seulement U2 libre
    const candidat2U = creerEquipement({ id: 'c', u: 2 });

    expect(premierePlace(baie24, [e1, e2], candidat2U)).toBe(5);
  });

  it('retourne null quand plus aucun espace suffisant n’existe', () => {
    const baie12: Baie = { hauteurU: 12, wattsMax: 1000, kgMax: 200 };
    const blocs = [
      creerEquipement({ id: '1', u: 4, position: 1 }),
      creerEquipement({ id: '2', u: 4, position: 5 }),
      creerEquipement({ id: '3', u: 3, position: 9 }),
    ];
    const candidat2U = creerEquipement({ id: '4', u: 2 });

    expect(premierePlace(baie12, blocs, candidat2U)).toBeNull();
  });
});

describe('totaux', () => {
  it('calcule les U occupés, watts, kg et BTU/h (W x 3,412)', () => {
    const liste = [
      creerEquipement({ id: '1', u: 2, watts: 500, kg: 24.2 }),
      creerEquipement({ id: '2', u: 1, watts: 100, kg: 4.4 }),
    ];
    const resultat = totaux(liste);

    expect(resultat.uOccupes).toBe(3);
    expect(resultat.watts).toBe(600);
    expect(resultat.kg).toBe(28.6);
    expect(resultat.btuHeure).toBe(Math.round(600 * 3.412));
  });
});

describe('alertes', () => {
  it('déclenche une attention au-delà de 80 % de puissance', () => {
    const eq = creerEquipement({ watts: 850, kg: 10, position: 1 });
    const res = alertes(baie24, [eq]);

    expect(res).toContainEqual({ code: 'puissance_80', niveau: 'attention' });
  });

  it('déclenche une alerte au-delà de 100 % de puissance sans doublon 80 %', () => {
    const eq = creerEquipement({ watts: 1100, kg: 10, position: 1 });
    const res = alertes(baie24, [eq]);

    expect(res).toContainEqual({ code: 'puissance_max', niveau: 'alerte' });
    expect(res.find((a) => a.code === 'puissance_80')).toBeUndefined();
  });

  it('déclenche une alerte si la charge totale dépasse kgMax', () => {
    const liste = [
      creerEquipement({ id: '1', kg: 120, position: 1 }),
      creerEquipement({ id: '2', kg: 95, position: 3 }),
    ];
    const res = alertes(baie24, liste);

    expect(res).toContainEqual({ code: 'charge_max', niveau: 'alerte' });
  });

  it('signale un onduleur qui dépasse la moitié basse de la baie', () => {
    // Dans une 24U, moitié basse = U1..U12. Position 12 en 2U monte jusqu'à U13.
    const ups = creerEquipement({
      id: 'ups',
      nom: 'Onduleur Principal',
      type: 'onduleur',
      u: 2,
      kg: 28,
      watts: 60,
      position: 12,
    });
    const res = alertes(baie24, [ups]);

    expect(res).toContainEqual({
      code: 'onduleur_haut',
      niveau: 'alerte',
      nomEquipement: 'Onduleur Principal',
    });
  });

  it('signale un équipement de plus de 20 kg placé au-dessus de la mi-hauteur', () => {
    const lourd = creerEquipement({
      id: 'san',
      nom: 'Stockage SAN',
      type: 'stockage',
      u: 2,
      kg: 26,
      watts: 200,
      position: 15,
    });
    const res = alertes(baie24, [lourd]);

    expect(res).toContainEqual({
      code: 'lourd_haut',
      niveau: 'attention',
      nomEquipement: 'Stockage SAN',
    });
  });
});

describe('planMontage et import/export JSON', () => {
  it('trie les équipements du bas vers le haut sans modifier le tableau initial', () => {
    const haut = creerEquipement({ id: 'haut', position: 20 });
    const bas = creerEquipement({ id: 'bas', position: 2 });
    const milieu = creerEquipement({ id: 'milieu', position: 10 });
    const source = [haut, bas, milieu];

    const plan = planMontage(source);

    expect(plan.map((e) => e.id)).toEqual(['bas', 'milieu', 'haut']);
    expect(source[0]?.id).toBe('haut');
  });

  it('exporte puis réimporte fidèlement une configuration valide', () => {
    const equipements = [
      creerEquipement({ id: 'a', position: 1, u: 2 }),
      creerEquipement({ id: 'b', position: 10, u: 1, type: 'commutateur' }),
    ];
    const json = exporter(baie24, equipements);
    const resultat = importer(json);

    expect(resultat.ok).toBe(true);
    if (resultat.ok) {
      expect(resultat.baie).toEqual(baie24);
      expect(resultat.equipements).toHaveLength(2);
      expect(resultat.equipements[1]?.type).toBe('commutateur');
    }
  });

  it('rejette un JSON invalide ou contenant des équipements qui se chevauchent', () => {
    expect(importer('{ invalide').ok).toBe(false);

    const hauteurInconnue = JSON.stringify({
      baie: { hauteurU: 18, wattsMax: 1000, kgMax: 200 },
      equipements: [],
    });
    expect(importer(hauteurInconnue).ok).toBe(false);

    const collision = JSON.stringify({
      baie: baie24,
      equipements: [
        creerEquipement({ id: '1', u: 2, position: 3 }),
        creerEquipement({ id: '2', u: 2, position: 4 }),
      ],
    });
    const resCollision = importer(collision);
    expect(resCollision.ok).toBe(false);
    if (!resCollision.ok) {
      expect(resCollision.erreur).toContain('chevauche');
    }
  });
});
