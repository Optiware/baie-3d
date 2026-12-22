import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Download,
  Flame,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import {
  alertes,
  Baie,
  Equipement,
  exporter,
  HauteurBaie,
  importer,
  peutPlacer,
  planMontage,
  premierePlace,
  totaux,
  uFin,
} from './regles';
import { BAIE_EXEMPLE, CATALOGUE, EQUIPEMENTS_EXEMPLE, ModeleCatalogue } from './catalogue';
import { Scene3D, VueCamera, webglDisponible } from './scene';
import { Langue, TEXTES } from './textes';
import { ChampValide } from './composants/ChampValide';

const CLE_ETAT = 'baie3d_etat_v1';
const CLE_LANGUE = 'baie3d_langue_v1';
const MAX_HISTORIQUE = 40;

interface EtatBaie {
  baie: Baie;
  equipements: Equipement[];
}

function chargerEtatInitial(): EtatBaie {
  try {
    const sauvegarde = window.localStorage.getItem(CLE_ETAT);
    if (sauvegarde) {
      const resultat = importer(sauvegarde);
      if (resultat.ok) {
        return { baie: resultat.baie, equipements: resultat.equipements };
      }
    }
  } catch {
    // Stockage local inaccessible : on bascule sur l'exemple
  }
  return { baie: BAIE_EXEMPLE, equipements: EQUIPEMENTS_EXEMPLE };
}

function chargerLangueInitiale(): Langue {
  try {
    const sauv = window.localStorage.getItem(CLE_LANGUE);
    if (sauv === 'en' || sauv === 'fr') {
      return sauv;
    }
  } catch {
    // Ignoré
  }
  return 'fr';
}

export default function App() {
  const [langue, setLangue] = useState<Langue>(chargerLangueInitiale);
  // L'état et son historique changent toujours ensemble.
  const [{ etat, historique }, setSuivi] = useState<{ etat: EtatBaie; historique: EtatBaie[] }>(
    () => ({ etat: chargerEtatInitial(), historique: [] }),
  );
  const [idSelectionne, setIdSelectionne] = useState<string | null>(null);
  const [modeChaleur, setModeChaleur] = useState(false);
  const [vueActive, setVueActive] = useState<VueCamera>('troisQuarts');
  const [erreurMessage, setErreurMessage] = useState<string | null>(null);
  const [aWebgl] = useState<boolean>(() => webglDisponible());

  const conteneur3dRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<Scene3D | null>(null);
  const inputFichierRef = useRef<HTMLInputElement | null>(null);

  const t = TEXTES[langue];

  const appliquerModification = useCallback((calculerSuivant: (actuel: EtatBaie) => EtatBaie | null) => {
    setSuivi((suivi) => {
      const suivant = calculerSuivant(suivi.etat);
      if (!suivant) {
        return suivi;
      }
      return {
        etat: suivant,
        historique: [...suivi.historique.slice(-(MAX_HISTORIQUE - 1)), suivi.etat],
      };
    });
  }, []);

  const annuler = useCallback(() => {
    setSuivi((suivi) => {
      const precedent = suivi.historique.at(-1);
      return precedent ? { etat: precedent, historique: suivi.historique.slice(0, -1) } : suivi;
    });
    setErreurMessage(null);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CLE_ETAT, exporter(etat.baie, etat.equipements));
    } catch {
      // Ignoré si quota dépassé
    }
  }, [etat]);

  useEffect(() => {
    document.documentElement.lang = langue;
    try {
      window.localStorage.setItem(CLE_LANGUE, langue);
    } catch {
      // Ignoré
    }
  }, [langue]);

  useEffect(() => {
    const surTouche = (ev: KeyboardEvent) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && !ev.shiftKey) {
        const cible = ev.target as HTMLElement | null;
        if (cible && (cible.tagName === 'INPUT' || cible.tagName === 'TEXTAREA')) {
          return;
        }
        ev.preventDefault();
        annuler();
      }
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [annuler]);

  const deplacerEquipement = useCallback(
    (id: string, nouvellePosition: number) => {
      appliquerModification((actuel) => {
        const eq = actuel.equipements.find((item) => item.id === id);
        if (!eq || eq.position === nouvellePosition) {
          return null;
        }
        if (!peutPlacer(actuel.baie, actuel.equipements, eq, nouvellePosition)) {
          return null;
        }
        return {
          ...actuel,
          equipements: actuel.equipements.map((item) =>
            item.id === id ? { ...item, position: nouvellePosition } : item,
          ),
        };
      });
    },
    [appliquerModification],
  );

  useEffect(() => {
    if (!aWebgl || !conteneur3dRef.current) {
      return;
    }
    const instance = new Scene3D(conteneur3dRef.current, {
      onSelection: (id) => setIdSelectionne(id),
      onDeplacer: (id, pos) => deplacerEquipement(id, pos),
    });
    sceneRef.current = instance;
    return () => {
      instance.detruire();
      sceneRef.current = null;
    };
  }, [aWebgl, deplacerEquipement]);

  useEffect(() => {
    sceneRef.current?.mettreAJour(
      etat.baie,
      etat.equipements,
      idSelectionne,
      modeChaleur,
    );
  }, [etat, idSelectionne, modeChaleur]);

  const bilan = useMemo(() => totaux(etat.equipements), [etat.equipements]);
  const listeAlertes = useMemo(
    () => alertes(etat.baie, etat.equipements),
    [etat.baie, etat.equipements],
  );
  const plan = useMemo(() => planMontage(etat.equipements), [etat.equipements]);
  const selection = useMemo(
    () => etat.equipements.find((item) => item.id === idSelectionne) ?? null,
    [etat.equipements, idSelectionne],
  );

  const niveauGlobal = listeAlertes.some((a) => a.niveau === 'alerte')
    ? 'alerte'
    : listeAlertes.length > 0
      ? 'attention'
      : 'ok';

  const changerHauteurBaie = (hauteur: HauteurBaie) => {
    const depasse = etat.equipements.some((eq) => uFin(eq.position, eq.u) > hauteur);
    if (depasse) {
      setErreurMessage(t.erreurHauteurReduite);
      return;
    }
    setErreurMessage(null);
    appliquerModification((actuel) => ({
      ...actuel,
      baie: { ...actuel.baie, hauteurU: hauteur },
    }));
  };

  const ajouterModele = (modele: ModeleCatalogue) => {
    const id = `eq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const brouillon = {
      id,
      nom: langue === 'fr' ? modele.nomFr : modele.nomEn,
      type: modele.type,
      u: modele.u,
      watts: modele.watts,
      kg: modele.kg,
      profondeurCm: modele.profondeurCm,
    };
    const pos = premierePlace(etat.baie, etat.equipements, brouillon);
    if (pos === null) {
      setErreurMessage(t.baiePleine);
      return;
    }
    setErreurMessage(null);
    appliquerModification((actuel) => ({
      ...actuel,
      equipements: [...actuel.equipements, { ...brouillon, position: pos }],
    }));
    setIdSelectionne(id);
  };

  const modifierBaie = (champs: Partial<Pick<Baie, 'wattsMax' | 'kgMax'>>) => {
    appliquerModification((actuel) => ({ ...actuel, baie: { ...actuel.baie, ...champs } }));
  };

  // L'identifiant est passé par le champ : quitter un champ en cliquant sur un autre
  // équipement doit modifier le premier, pas le second.
  const modifierEquipement = (
    id: string,
    champs: Partial<Pick<Equipement, 'nom' | 'watts' | 'kg'>>,
  ) => {
    appliquerModification((actuel) => ({
      ...actuel,
      equipements: actuel.equipements.map((item) =>
        item.id === id ? { ...item, ...champs } : item,
      ),
    }));
  };

  const retirerEquipement = (id: string) => {
    appliquerModification((actuel) => ({
      ...actuel,
      equipements: actuel.equipements.filter((item) => item.id !== id),
    }));
    if (idSelectionne === id) {
      setIdSelectionne(null);
    }
  };

  const changerVue3D = (vue: VueCamera) => {
    setVueActive(vue);
    sceneRef.current?.changerVue(vue);
  };

  const telechargerJson = () => {
    const contenu = exporter(etat.baie, etat.equipements);
    const blob = new Blob([contenu], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = `baie-${etat.baie.hauteurU}u.json`;
    lien.click();
    URL.revokeObjectURL(url);
  };

  const importerFichier = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = ev.target.files?.[0];
    ev.target.value = '';
    if (!fichier) return;
    const texte = await fichier.text();
    const resultat = importer(texte);
    if (!resultat.ok) {
      setErreurMessage(`${t.erreurImportTitre} ${resultat.erreur}`);
      return;
    }
    setErreurMessage(null);
    appliquerModification(() => ({
      baie: resultat.baie,
      equipements: resultat.equipements,
    }));
    setIdSelectionne(null);
  };

  const chargerExemple = () => {
    setErreurMessage(null);
    appliquerModification(() => ({
      baie: BAIE_EXEMPLE,
      equipements: EQUIPEMENTS_EXEMPLE,
    }));
    setIdSelectionne(null);
  };

  const ratioU = Math.min(100, (bilan.uOccupes / etat.baie.hauteurU) * 100);
  const ratioWatts = Math.min(100, (bilan.watts / etat.baie.wattsMax) * 100);
  const ratioKg = Math.min(100, (bilan.kg / etat.baie.kgMax) * 100);

  const classeWatts =
    bilan.watts > etat.baie.wattsMax
      ? 'alerte'
      : bilan.watts > etat.baie.wattsMax * 0.8
        ? 'attention'
        : '';
  const classeKg = bilan.kg > etat.baie.kgMax ? 'alerte' : '';

  return (
    <div className="page">
      <header className="entete">
        <div className="entete-titres">
          <p className="petit-titre">{t.sousTitre}</p>
          <h1 className="titre-principal">{t.titre}</h1>
        </div>

        <div className="barre-outils">
          <button
            type="button"
            className="bouton"
            onClick={annuler}
            disabled={historique.length === 0}
            title="Ctrl+Z"
          >
            <Undo2 size={15} />
            {t.annuler}
          </button>

          <button type="button" className="bouton" onClick={() => window.print()}>
            <Printer size={15} />
            {t.imprimer}
          </button>

          <button type="button" className="bouton" onClick={telechargerJson}>
            <Download size={15} />
            {t.exporter}
          </button>

          <button
            type="button"
            className="bouton"
            onClick={() => inputFichierRef.current?.click()}
          >
            <Upload size={15} />
            {t.importer}
          </button>
          <input
            ref={inputFichierRef}
            type="file"
            accept="application/json,.json"
            onChange={importerFichier}
            hidden
          />

          <button type="button" className="bouton" onClick={chargerExemple}>
            <RotateCcw size={15} />
            {t.reinitialiser}
          </button>

          <div className="pilule-langue" role="group" aria-label="Langue / Language">
            <button
              type="button"
              className={langue === 'fr' ? 'actif' : ''}
              onClick={() => setLangue('fr')}
              aria-pressed={langue === 'fr'}
            >
              FR
            </button>
            <button
              type="button"
              className={langue === 'en' ? 'actif' : ''}
              onClick={() => setLangue('en')}
              aria-pressed={langue === 'en'}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      {erreurMessage && (
        <div className="banniere-erreur" role="alert">
          <span>
            <AlertTriangle size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
            {erreurMessage}
          </span>
          <button
            type="button"
            className="bouton"
            onClick={() => setErreurMessage(null)}
          >
            OK
          </button>
        </div>
      )}

      <main className="grille-bento">
        {/* Colonne gauche : réglages de la baie & catalogue */}
        <div className="colonne">
          <section className="carte">
            <div className="entete-carte">
              <h2 className="petit-titre">{t.reglagesBaie}</h2>
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--cyan-glow)' }}>
                19&quot; / 100 cm
              </span>
            </div>
            <div className="grille-champs">
              <div className="champ champ-large">
                <label htmlFor="select-hauteur">{t.hauteurBaie}</label>
                <select
                  id="select-hauteur"
                  value={etat.baie.hauteurU}
                  onChange={(e) => changerHauteurBaie(Number(e.target.value) as HauteurBaie)}
                >
                  <option value={12}>12 U (53,3 cm)</option>
                  <option value={24}>24 U (106,7 cm)</option>
                  <option value={42}>42 U (186,7 cm)</option>
                </select>
              </div>

              <ChampValide
                id="input-watts-max"
                label={t.puissanceMax}
                valeur={etat.baie.wattsMax}
                min={100}
                step={100}
                onValider={(v) => modifierBaie({ wattsMax: Number(v) })}
              />

              <ChampValide
                id="input-kg-max"
                label={t.chargeMax}
                valeur={etat.baie.kgMax}
                min={20}
                step={10}
                onValider={(v) => modifierBaie({ kgMax: Number(v) })}
              />
            </div>
          </section>

          <section className="carte">
            <div className="entete-carte">
              <h2 className="petit-titre">{t.catalogue}</h2>
            </div>
            <div className="liste-catalogue">
              {CATALOGUE.map((modele) => {
                const nomAffiche = langue === 'fr' ? modele.nomFr : modele.nomEn;
                const posLibre = premierePlace(etat.baie, etat.equipements, {
                  id: '__test__',
                  nom: nomAffiche,
                  type: modele.type,
                  u: modele.u,
                  watts: modele.watts,
                  kg: modele.kg,
                  profondeurCm: modele.profondeurCm,
                });
                return (
                  <div key={modele.code} className="item-catalogue">
                    <div className="item-catalogue-infos">
                      <span className="item-catalogue-nom">{nomAffiche}</span>
                      <span className="item-catalogue-meta">
                        {modele.u}U · {modele.profondeurCm}cm · {modele.watts}W · {modele.kg}kg
                      </span>
                    </div>
                    <button
                      type="button"
                      className="bouton"
                      disabled={posLibre === null}
                      onClick={() => ajouterModele(modele)}
                    >
                      <Plus size={14} />
                      {t.ajouter}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Colonne centrale : visualisation 3D */}
        <section className="carte carte-scene">
          <div className="entete-carte" style={{ marginBottom: 0 }}>
            <h2 className="petit-titre">{t.vue3d}</h2>
            <div className="controles-vue">
              <button
                type="button"
                className={`bouton ${vueActive === 'face' ? 'bouton-actif' : ''}`}
                onClick={() => changerVue3D('face')}
                disabled={!aWebgl}
              >
                {t.vueFace}
              </button>
              <button
                type="button"
                className={`bouton ${vueActive === 'arriere' ? 'bouton-actif' : ''}`}
                onClick={() => changerVue3D('arriere')}
                disabled={!aWebgl}
              >
                {t.vueArriere}
              </button>
              <button
                type="button"
                className={`bouton ${vueActive === 'troisQuarts' ? 'bouton-actif' : ''}`}
                onClick={() => changerVue3D('troisQuarts')}
                disabled={!aWebgl}
              >
                {t.vueTroisQuarts}
              </button>
              <button
                type="button"
                className={`bouton ${modeChaleur ? 'bouton-actif' : ''}`}
                onClick={() => setModeChaleur((v) => !v)}
                disabled={!aWebgl}
                aria-pressed={modeChaleur}
              >
                <Flame size={14} />
                {t.modeChaleur}
              </button>
            </div>
          </div>

          {aWebgl ? (
            <>
              <div ref={conteneur3dRef} className="cadre-canvas" />
              <p className="legende-scene">{t.aide3d}</p>
            </>
          ) : (
            <div className="message-webgl" role="status">
              {t.webglAbsent}
            </div>
          )}
        </section>

        {/* Colonne droite : jauges, alertes et fiche sélection */}
        <div className="colonne">
          <section className="carte">
            <div className="entete-carte">
              <h2 className="petit-titre">{t.jauges}</h2>
            </div>

            <div className="liste-jauges">
              <div>
                <div className="jauge-ligne">
                  <span>{t.occupationU}</span>
                  <span className="jauge-valeur">
                    {bilan.uOccupes} / {etat.baie.hauteurU} U
                  </span>
                </div>
                <div className="barre-fond">
                  <div
                    className="barre-remplissage"
                    style={{ width: `${ratioU}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="jauge-ligne">
                  <span>{t.puissance}</span>
                  <span className="jauge-valeur">
                    {bilan.watts} / {etat.baie.wattsMax} W
                  </span>
                </div>
                <div className="barre-fond">
                  <div
                    className={`barre-remplissage ${classeWatts}`}
                    style={{ width: `${ratioWatts}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="jauge-ligne">
                  <span>{t.charge}</span>
                  <span className="jauge-valeur">
                    {bilan.kg} / {etat.baie.kgMax} kg
                  </span>
                </div>
                <div className="barre-fond">
                  <div
                    className={`barre-remplissage ${classeKg}`}
                    style={{ width: `${ratioKg}%` }}
                  />
                </div>
              </div>

              <div className="bloc-btu">
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {t.dissipation}
                </span>
                <span className="jauge-valeur">{bilan.btuHeure} BTU/h</span>
              </div>
            </div>
          </section>

          <section
            className={`carte ${
              niveauGlobal === 'alerte'
                ? 'ligne-magenta'
                : niveauGlobal === 'attention'
                  ? 'ligne-jaune'
                  : 'ligne-verte'
            }`}
          >
            <div className="entete-carte">
              <h2 className="petit-titre">{t.alertesTitre}</h2>
              {niveauGlobal === 'ok' && (
                <span className="badge badge-ok">{t.badgeOk}</span>
              )}
              {niveauGlobal === 'attention' && (
                <span className="badge badge-attention">{t.badgeAttention}</span>
              )}
              {niveauGlobal === 'alerte' && (
                <span className="badge badge-alerte">{t.badgeAlerte}</span>
              )}
            </div>

            {listeAlertes.length === 0 ? (
              <p className="texte-discret">{t.aucuneAlerte}</p>
            ) : (
              <ul className="liste-alertes">
                {listeAlertes.map((al, index) => (
                  <li
                    key={`${al.code}-${al.nomEquipement ?? index}`}
                    className={`item-alerte ${al.niveau}`}
                  >
                    {t.messageAlerte(al.code, al.nomEquipement)}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="carte">
            <div className="entete-carte">
              <h2 className="petit-titre">{t.selectionTitre}</h2>
              {selection && (
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--cyan-glow)' }}>
                  {t.types[selection.type]}
                </span>
              )}
            </div>

            {!selection ? (
              <p className="texte-discret">{t.aucuneSelection}</p>
            ) : (
              <div className="fiche-selection">
                <div className="meta-selection">
                  <span>
                    {t.positionActuelle}: U{selection.position}
                    {selection.u > 1 ? `–U${uFin(selection.position, selection.u)}` : ''} ({selection.u}U)
                  </span>
                  <span>
                    {t.profondeur}: {selection.profondeurCm} cm
                  </span>
                </div>

                <div className="grille-champs">
                  <ChampValide
                    key={`nom-${selection.id}`}
                    id="edit-nom"
                    label={t.champNom}
                    valeur={selection.nom}
                    large
                    onValider={(v) => modifierEquipement(selection.id, { nom: v })}
                  />

                  <ChampValide
                    key={`watts-${selection.id}`}
                    id="edit-watts"
                    label={t.champWatts}
                    valeur={selection.watts}
                    min={0}
                    step={5}
                    onValider={(v) => modifierEquipement(selection.id, { watts: Number(v) })}
                  />

                  <ChampValide
                    key={`kg-${selection.id}`}
                    id="edit-kg"
                    label={t.champKg}
                    valeur={selection.kg}
                    min={0}
                    step={0.5}
                    onValider={(v) => modifierEquipement(selection.id, { kg: Number(v) })}
                  />
                </div>

                <div className="actions-selection">
                  <button
                    type="button"
                    className="bouton"
                    disabled={
                      !peutPlacer(etat.baie, etat.equipements, selection, selection.position + 1)
                    }
                    onClick={() => deplacerEquipement(selection.id, selection.position + 1)}
                  >
                    <ArrowUp size={14} />
                    {t.monter}
                  </button>

                  <button
                    type="button"
                    className="bouton"
                    disabled={
                      !peutPlacer(etat.baie, etat.equipements, selection, selection.position - 1)
                    }
                    onClick={() => deplacerEquipement(selection.id, selection.position - 1)}
                  >
                    <ArrowDown size={14} />
                    {t.descendre}
                  </button>

                  <button
                    type="button"
                    className="bouton bouton-danger"
                    onClick={() => retirerEquipement(selection.id)}
                  >
                    <Trash2 size={14} />
                    {t.retirer}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Liste complète accessible au clavier + tableau imprimable */}
      <section className="carte carte-plan">
        <div className="impression-entete">
          <h1>{t.planImpressionTitre} — {etat.baie.hauteurU}U</h1>
          <p>
            {t.occupationU}: {bilan.uOccupes}/{etat.baie.hauteurU} U | {t.puissance}: {bilan.watts}/{etat.baie.wattsMax} W | {t.charge}: {bilan.kg}/{etat.baie.kgMax} kg | {bilan.btuHeure} BTU/h
          </p>
        </div>

        <div className="entete-carte">
          <h2 className="petit-titre">{t.listeClavierTitre}</h2>
        </div>

        {plan.length === 0 ? (
          <p className="texte-discret">{t.baieVide}</p>
        ) : (
          <div className="conteneur-tableau">
            <table className="tableau-plan">
              <thead>
                <tr>
                  <th>{t.colPosition}</th>
                  <th>{t.colNom}</th>
                  <th>{t.colType}</th>
                  <th>{t.colDimensions}</th>
                  <th>{t.colPuissance}</th>
                  <th>{t.colMasse}</th>
                  <th className="col-actions">{t.colActions}</th>
                </tr>
              </thead>
              <tbody>
                {plan.map((eq) => {
                  const fin = uFin(eq.position, eq.u);
                  const etiquetteU = eq.u > 1 ? `U${eq.position}–U${fin}` : `U${eq.position}`;
                  const peutMonter = peutPlacer(
                    etat.baie,
                    etat.equipements,
                    eq,
                    eq.position + 1,
                  );
                  const peutDescendre = peutPlacer(
                    etat.baie,
                    etat.equipements,
                    eq,
                    eq.position - 1,
                  );

                  return (
                    <tr
                      key={eq.id}
                      className={eq.id === idSelectionne ? 'ligne-selectionnee' : ''}
                    >
                      <td className="mono">{etiquetteU}</td>
                      <td>
                        <button
                          type="button"
                          className="bouton-ligne-nom"
                          onClick={() => setIdSelectionne(eq.id)}
                        >
                          {eq.nom}
                        </button>
                      </td>
                      <td>{t.types[eq.type]}</td>
                      <td className="mono">
                        {eq.u}U · {eq.profondeurCm} cm
                      </td>
                      <td className="mono">{eq.watts} W</td>
                      <td className="mono">{eq.kg} kg</td>
                      <td className="col-actions">
                        <div className="actions-ligne">
                          <button
                            type="button"
                            className="bouton"
                            disabled={!peutMonter}
                            onClick={() => deplacerEquipement(eq.id, eq.position + 1)}
                            aria-label={`${t.monter} ${eq.nom}`}
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="bouton"
                            disabled={!peutDescendre}
                            onClick={() => deplacerEquipement(eq.id, eq.position - 1)}
                            aria-label={`${t.descendre} ${eq.nom}`}
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            className="bouton bouton-danger"
                            onClick={() => retirerEquipement(eq.id)}
                            aria-label={`${t.retirer} ${eq.nom}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
