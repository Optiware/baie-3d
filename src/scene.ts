/**
 * Scène Three.js autonome pour visualiser et manipuler une baie 19 pouces à l'échelle :
 * 1U = 4,445 cm, largeur utile = 48,26 cm, profondeur du châssis = 100 cm.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Baie, Equipement, peutPlacer } from './regles';

export type VueCamera = 'face' | 'arriere' | 'troisQuarts';

export interface CallbacksScene {
  onSelection: (id: string | null) => void;
  onDeplacer: (id: string, nouvellePosition: number) => void;
}

const U_M = 0.04445;
const LARGEUR_19P_M = 0.4826;
const PROFONDEUR_BAIE_M = 1.0;
const RAIL_LARGEUR_M = 0.032;
const Z_RAIL_AVANT = PROFONDEUR_BAIE_M / 2;

export function webglDisponible(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

function couleurChaleur(wattsParU: number): THREE.Color {
  // 0 W/U -> vert (#10b981), ~140 W/U -> jaune (#eab308), >= 280 W/U -> magenta (#ec4899)
  const ratio = Math.max(0, Math.min(1, wattsParU / 280));
  const vert = new THREE.Color('#10b981');
  const jaune = new THREE.Color('#eab308');
  const magenta = new THREE.Color('#ec4899');
  if (ratio < 0.5) {
    return vert.lerp(jaune, ratio * 2);
  }
  return jaune.lerp(magenta, (ratio - 0.5) * 2);
}

function dessinerTextureRail(hauteurU: number): THREE.CanvasTexture {
  const pxParU = 40;
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = hauteurU * pxParU;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let u = 1; u <= hauteurU; u++) {
      const yHaut = (hauteurU - u) * pxParU;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, yHaut);
      ctx.lineTo(canvas.width, yHaut);
      ctx.stroke();

      // Trois trous carrés normalisés EIA-310 par U
      ctx.fillStyle = '#090d16';
      for (const offset of [6, 18, 30]) {
        ctx.fillRect(10, yHaut + offset, 8, 6);
      }

      ctx.fillStyle = u % 2 === 0 ? '#e2e8f0' : '#38bdf8';
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`U${u}`, canvas.width - 10, yHaut + pxParU / 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function dessinerFacadeAvant(eq: Equipement, modeChaleur: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.max(64, eq.u * 64);
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const teinteFond = modeChaleur
      ? `#${couleurChaleur(eq.watts / eq.u).getHexString()}`
      : '#1f2937';
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = teinteFond;
    ctx.globalAlpha = modeChaleur ? 0.42 : 1;
    ctx.fillRect(18, 4, canvas.width - 36, canvas.height - 8);
    ctx.globalAlpha = 1;

    // Oreilles de fixation 19 pouces
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 18, canvas.height);
    ctx.fillRect(canvas.width - 18, 0, 18, canvas.height);
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(5, 10, 7, 7);
    ctx.fillRect(5, canvas.height - 17, 7, 7);
    ctx.fillRect(canvas.width - 12, 10, 7, 7);
    ctx.fillRect(canvas.width - 12, canvas.height - 17, 7, 7);

    // Détails distinctifs selon le type d'équipement
    if (eq.type === 'serveur') {
      const nbBaies = eq.u >= 2 ? 8 : 4;
      for (let i = 0; i < nbBaies; i++) {
        const x = 28 + i * 38;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x, 12, 32, canvas.height - 24);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(x + 4, 16, 5, 5);
      }
      // Grille d'aération à droite et voyant alimentation
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(350, 14, 110, canvas.height - 28);
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(476, 22, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (eq.type === 'commutateur') {
      for (let bloc = 0; bloc < 2; bloc++) {
        for (let p = 0; p < 12; p++) {
          const x = 28 + bloc * 176 + p * 14;
          ctx.fillStyle = '#090d16';
          ctx.fillRect(x, 14, 11, 14);
          ctx.fillRect(x, 32, 11, 14);
          ctx.fillStyle = p % 3 === 0 ? '#10b981' : '#eab308';
          ctx.fillRect(x + 2, 9, 4, 3);
        }
      }
      // Ports SFP+ à droite
      for (let s = 0; s < 4; s++) {
        ctx.strokeStyle = '#06b6d4';
        ctx.strokeRect(390 + s * 22, 20, 18, 22);
      }
    } else if (eq.type === 'brassage') {
      for (let p = 0; p < 24; p++) {
        const x = 26 + p * 19;
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x, 12, 14, 7);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(x, 22, 14, 18);
      }
    } else if (eq.type === 'stockage') {
      const colonnes = 6;
      const lignes = Math.max(2, eq.u);
      const larg = 68;
      const haut = Math.floor((canvas.height - 24) / lignes) - 4;
      for (let r = 0; r < lignes; r++) {
        for (let c = 0; c < colonnes; c++) {
          const x = 28 + c * (larg + 5);
          const y = 12 + r * (haut + 4);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(x, y, larg, haut);
          ctx.strokeStyle = '#475569';
          ctx.strokeRect(x, y, larg, haut);
          ctx.fillStyle = '#06b6d4';
          ctx.fillRect(x + larg - 10, y + 4, 5, 5);
        }
      }
    } else if (eq.type === 'onduleur') {
      // Ouïes latérales + afficheur LCD central
      ctx.fillStyle = '#090d16';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(32, 16 + i * 15, 120, 7);
        ctx.fillRect(360, 16 + i * 15, 120, 7);
      }
      ctx.fillStyle = '#083344';
      ctx.fillRect(186, 22, 140, canvas.height - 44);
      ctx.strokeStyle = '#06b6d4';
      ctx.strokeRect(186, 22, 140, canvas.height - 44);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('230V OK', 256, canvas.height / 2 - 2);
    }

    // Bandeau d'étiquette lisible
    ctx.fillStyle = 'rgba(11, 17, 32, 0.86)';
    ctx.fillRect(24, canvas.height - 24, 240, 19);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(eq.nom.slice(0, 28), 30, canvas.height - 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function dessinerFaceArriere(eq: Equipement): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.max(64, eq.u * 64);
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    if (eq.type === 'brassage') {
      // Réglette arrière IDC
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(24, 18, canvas.width - 48, 26);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(30 + i * 19, 22, 12, 18);
      }
    } else {
      // Ventilateurs d'extraction circulaires
      const nbVentilos = eq.type === 'commutateur' ? 2 : 4;
      const rayon = Math.min(26, canvas.height / 2 - 10);
      for (let i = 0; i < nbVentilos; i++) {
        const cx = 60 + i * (rayon * 2 + 18);
        const cy = canvas.height / 2;
        ctx.fillStyle = '#0b1120';
        ctx.beginPath();
        ctx.arc(cx, cy, rayon, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Prises d'alimentation IEC à droite
      const nbAlims = eq.watts > 250 || eq.type === 'onduleur' ? 2 : 1;
      for (let a = 0; a < nbAlims; a++) {
        const x = canvas.width - 70 - a * 58;
        const y = canvas.height / 2 - 16;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(x, y, 44, 32);
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, 44, 32);
      }
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${eq.profondeurCm} cm | ${eq.watts} W`, canvas.width - 16, 16);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Scene3D {
  private conteneur: HTMLElement;
  private callbacks: CallbacksScene;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private resizeObserver: ResizeObserver;

  private groupeCadre = new THREE.Group();
  private groupeEquipements = new THREE.Group();
  private gabaritGroupe = new THREE.Group();
  private gabaritMesh: THREE.Mesh;
  private gabaritBordure: THREE.LineSegments;

  private meshesParId = new Map<string, THREE.Mesh>();
  private baie: Baie = { hauteurU: 24, wattsMax: 2500, kgMax: 350 };
  private equipements: Equipement[] = [];
  private idSelectionne: string | null = null;
  private modeChaleur = false;
  private hauteurCadreConstruite = 0;

  private rafId: number | null = null;
  private raycaster = new THREE.Raycaster();
  private planGlissement = new THREE.Plane(new THREE.Vector3(0, 0, 1), -Z_RAIL_AVANT);

  private dragActif: {
    pointerId: number;
    eq: Equipement;
    startX: number;
    startY: number;
    deltaY: number;
    enMouvement: boolean;
    uCible: number;
    valide: boolean;
  } | null = null;

  constructor(conteneur: HTMLElement, callbacks: CallbacksScene) {
    this.conteneur = conteneur;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0b1120');

    const larg = Math.max(1, conteneur.clientWidth);
    const haut = Math.max(1, conteneur.clientHeight);
    this.camera = new THREE.PerspectiveCamera(42, larg / haut, 0.05, 25);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(larg, haut);
    conteneur.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = false;
    this.controls.minDistance = 0.6;
    this.controls.maxDistance = 5.5;
    this.controls.addEventListener('change', this.demanderRendu);

    const lumiereAmbiante = new THREE.AmbientLight('#f8fafc', 2.2);
    const lumiereAvant = new THREE.DirectionalLight('#ffffff', 2.4);
    lumiereAvant.position.set(1.8, 2.5, 2.6);
    const lumiereArriere = new THREE.DirectionalLight('#38bdf8', 1.0);
    lumiereArriere.position.set(-1.8, 1.8, -2.5);
    this.scene.add(lumiereAmbiante, lumiereAvant, lumiereArriere);

    this.scene.add(this.groupeCadre, this.groupeEquipements, this.gabaritGroupe);

    // Gabarit d'aimantation U réutilisé pendant le glissement
    const geomGabarit = new THREE.BoxGeometry(1, 1, 1);
    const matGabarit = new THREE.MeshBasicMaterial({
      color: '#10b981',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.gabaritMesh = new THREE.Mesh(geomGabarit, matGabarit);

    const edgesGeom = new THREE.EdgesGeometry(geomGabarit);
    const matBord = new THREE.LineBasicMaterial({ color: '#10b981' });
    this.gabaritBordure = new THREE.LineSegments(edgesGeom, matBord);

    this.gabaritGroupe.add(this.gabaritMesh, this.gabaritBordure);
    this.gabaritGroupe.visible = false;

    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', this.surPointerDown);
    dom.addEventListener('pointermove', this.surPointerMove);
    dom.addEventListener('pointerup', this.surPointerUp);
    dom.addEventListener('pointercancel', this.surPointerUp);

    this.resizeObserver = new ResizeObserver(() => this.redimensionner());
    this.resizeObserver.observe(conteneur);
  }

  public mettreAJour(
    baie: Baie,
    equipements: Equipement[],
    idSelectionne: string | null,
    modeChaleur: boolean,
  ): void {
    const hauteurChangee = baie.hauteurU !== this.hauteurCadreConstruite;
    this.baie = baie;
    this.equipements = equipements;
    this.idSelectionne = idSelectionne;
    this.modeChaleur = modeChaleur;

    if (hauteurChangee) {
      this.reconstruireCadre();
      this.changerVue('troisQuarts');
    }
    this.reconstruireEquipements();
    this.demanderRendu();
  }

  public changerVue(vue: VueCamera): void {
    const hTotale = this.baie.hauteurU * U_M;
    const centreY = hTotale / 2;
    const recul = Math.max(1.35, hTotale * 1.45);
    // Distance qui fait tenir toute la façade, en hauteur comme en largeur.
    const demiAngle = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const besoin = Math.max(hTotale, 0.75 / this.camera.aspect);
    const distanceFace = Z_RAIL_AVANT + (besoin * 0.58) / demiAngle;

    this.controls.target.set(0, centreY, 0);
    if (vue === 'face') {
      this.camera.position.set(0, centreY, distanceFace);
    } else if (vue === 'arriere') {
      this.camera.position.set(0, centreY, -distanceFace);
    } else {
      this.camera.position.set(recul * 0.85, centreY + hTotale * 0.25, recul * 0.95);
    }
    this.controls.update();
    this.demanderRendu();
  }

  private demanderRendu = (): void => {
    if (this.rafId !== null) {
      return;
    }
    this.rafId = window.requestAnimationFrame(() => {
      this.rafId = null;
      this.renderer.render(this.scene, this.camera);
    });
  };

  private redimensionner(): void {
    const larg = Math.max(1, this.conteneur.clientWidth);
    const haut = Math.max(1, this.conteneur.clientHeight);
    this.camera.aspect = larg / haut;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(larg, haut);
    this.demanderRendu();
  }

  private viderGroupe(groupe: THREE.Group): void {
    while (groupe.children.length > 0) {
      const enfant = groupe.children[0];
      if (!enfant) break;
      groupe.remove(enfant);
      enfant.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (m instanceof THREE.MeshStandardMaterial && m.map) {
              m.map.dispose();
            }
            if (m instanceof THREE.MeshBasicMaterial && m.map) {
              m.map.dispose();
            }
            m.dispose();
          }
        }
      });
    }
  }

  private reconstruireCadre(): void {
    this.viderGroupe(this.groupeCadre);
    this.hauteurCadreConstruite = this.baie.hauteurU;

    const hU = this.baie.hauteurU * U_M;
    const largExt = LARGEUR_19P_M + RAIL_LARGEUR_M * 2 + 0.04;
    const profExt = PROFONDEUR_BAIE_M + 0.04;

    const matChassis = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.6,
      metalness: 0.4,
    });

    // Socle et toit ajourés
    const geomSocle = new THREE.BoxGeometry(largExt, 0.025, profExt);
    const socle = new THREE.Mesh(geomSocle, matChassis);
    socle.position.set(0, -0.0125, 0);

    const geomToit = new THREE.BoxGeometry(largExt, 0.025, profExt);
    const toit = new THREE.Mesh(geomToit.clone(), matChassis.clone());
    geomToit.dispose();
    toit.position.set(0, hU + 0.0125, 0);
    this.groupeCadre.add(socle, toit);

    // 4 montants gradués avec numéros de U lisibles devant et derrière
    const texRail = dessinerTextureRail(this.baie.hauteurU);
    const matRailNeutre = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.5,
      metalness: 0.5,
    });
    const matRailGradue = new THREE.MeshStandardMaterial({
      map: texRail,
      roughness: 0.5,
    });

    const xRail = LARGEUR_19P_M / 2 + RAIL_LARGEUR_M / 2;
    const zRails = [Z_RAIL_AVANT, -Z_RAIL_AVANT];
    const xRails = [-xRail, xRail];

    for (const z of zRails) {
      for (const x of xRails) {
        const geomRail = new THREE.BoxGeometry(RAIL_LARGEUR_M, hU, 0.018);
        const mats = [
          matRailNeutre.clone(),
          matRailNeutre.clone(),
          matRailNeutre.clone(),
          matRailNeutre.clone(),
          matRailGradue.clone(),
          matRailGradue.clone(),
        ];
        const rail = new THREE.Mesh(geomRail, mats);
        rail.position.set(x, hU / 2, z);
        this.groupeCadre.add(rail);
      }
    }

    // Traverses latérales haut/bas reliant l'avant et l'arrière
    for (const x of [-largExt / 2 + 0.012, largExt / 2 - 0.012]) {
      for (const y of [0.008, hU - 0.008]) {
        const geomTrav = new THREE.BoxGeometry(0.02, 0.016, PROFONDEUR_BAIE_M);
        const trav = new THREE.Mesh(geomTrav, matRailNeutre.clone());
        trav.position.set(x, y, 0);
        this.groupeCadre.add(trav);
      }
    }

    // Grille au sol pour repérer l'avant (+Z cyan) de l'arrière
    const grille = new THREE.GridHelper(1.8, 18, '#06b6d4', '#1e293b');
    grille.position.y = -0.026;
    this.groupeCadre.add(grille);

    matRailNeutre.dispose();
  }

  private positionYPourU(positionU: number, hauteurEquipementU: number): number {
    return ((positionU - 1) + hauteurEquipementU / 2) * U_M;
  }

  private reconstruireEquipements(): void {
    this.viderGroupe(this.groupeEquipements);
    this.meshesParId.clear();

    for (const eq of this.equipements) {
      const hM = eq.u * U_M - 0.0025;
      const profM = eq.profondeurCm / 100;
      const geom = new THREE.BoxGeometry(LARGEUR_19P_M, hM, profM);

      const couleurCorps = this.modeChaleur
        ? couleurChaleur(eq.watts / eq.u)
        : new THREE.Color('#3b4a63');

      const matCote = new THREE.MeshStandardMaterial({
        color: couleurCorps,
        roughness: 0.55,
        metalness: 0.35,
      });
      const matAvant = new THREE.MeshStandardMaterial({
        map: dessinerFacadeAvant(eq, this.modeChaleur),
        roughness: 0.45,
      });
      const matArriere = new THREE.MeshStandardMaterial({
        map: dessinerFaceArriere(eq),
        roughness: 0.5,
      });

      const mats = [
        matCote,
        matCote.clone(),
        matCote.clone(),
        matCote.clone(),
        matAvant,
        matArriere,
      ];

      const mesh = new THREE.Mesh(geom, mats);
      const y = this.positionYPourU(eq.position, eq.u);
      const z = Z_RAIL_AVANT - profM / 2;
      mesh.position.set(0, y, z);
      mesh.userData = { idEquipement: eq.id };

      if (eq.id === this.idSelectionne) {
        const edges = new THREE.EdgesGeometry(geom);
        const contour = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: '#06b6d4' }),
        );
        mesh.add(contour);
      }

      this.groupeEquipements.add(mesh);
      this.meshesParId.set(eq.id, mesh);
    }
  }

  private coordonneesNormalisees(ev: PointerEvent): THREE.Vector2 {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    return new THREE.Vector2(x, y);
  }

  private intersectionPlanAvant(ev: PointerEvent): THREE.Vector3 | null {
    const ndc = this.coordonneesNormalisees(ev);
    this.raycaster.setFromCamera(ndc, this.camera);
    const cible = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.planGlissement, cible);
  }

  private surPointerDown = (ev: PointerEvent): void => {
    if (ev.button !== 0 && ev.pointerType === 'mouse') {
      return;
    }
    const ndc = this.coordonneesNormalisees(ev);
    this.raycaster.setFromCamera(ndc, this.camera);
    const meshes = Array.from(this.meshesParId.values());
    const impacts = this.raycaster.intersectObjects(meshes, false);

    if (impacts.length === 0 || !impacts[0]) {
      return;
    }

    const id = impacts[0].object.userData.idEquipement as string | undefined;
    const eq = this.equipements.find((item) => item.id === id);
    if (!eq) {
      return;
    }

    // Plan vertical passant par la caméra en orientation pour glisser aussi depuis l'arrière
    const normalePlan = new THREE.Vector3();
    this.camera.getWorldDirection(normalePlan);
    normalePlan.y = 0;
    if (normalePlan.lengthSq() < 0.001) {
      normalePlan.set(0, 0, -1);
    }
    normalePlan.normalize().negate();
    this.planGlissement.setFromNormalAndCoplanarPoint(normalePlan, impacts[0].point);

    const pt = this.intersectionPlanAvant(ev);
    const yMesh = this.positionYPourU(eq.position, eq.u);
    const deltaY = pt ? yMesh - pt.y : 0;

    this.controls.enabled = false;
    this.renderer.domElement.setPointerCapture(ev.pointerId);

    this.dragActif = {
      pointerId: ev.pointerId,
      eq,
      startX: ev.clientX,
      startY: ev.clientY,
      deltaY,
      enMouvement: false,
      uCible: eq.position,
      valide: true,
    };
  };

  private surPointerMove = (ev: PointerEvent): void => {
    if (!this.dragActif || ev.pointerId !== this.dragActif.pointerId) {
      return;
    }

    const dx = ev.clientX - this.dragActif.startX;
    const dy = ev.clientY - this.dragActif.startY;
    if (!this.dragActif.enMouvement && Math.hypot(dx, dy) < 5) {
      return;
    }
    this.dragActif.enMouvement = true;

    const pt = this.intersectionPlanAvant(ev);
    if (!pt) {
      return;
    }

    const eq = this.dragActif.eq;
    const centreYCible = pt.y + this.dragActif.deltaY;
    const uBrut = Math.round(centreYCible / U_M - eq.u / 2 + 1);
    const uMax = Math.max(1, this.baie.hauteurU - eq.u + 1);
    const uAimante = Math.max(1, Math.min(uMax, uBrut));

    const valide = peutPlacer(this.baie, this.equipements, eq, uAimante);
    this.dragActif.uCible = uAimante;
    this.dragActif.valide = valide;

    const mesh = this.meshesParId.get(eq.id);
    const yAimante = this.positionYPourU(uAimante, eq.u);
    const profM = eq.profondeurCm / 100;
    const zMesh = Z_RAIL_AVANT - profM / 2;

    if (mesh) {
      mesh.position.y = yAimante;
    }

    const hM = eq.u * U_M;
    this.gabaritGroupe.visible = true;
    this.gabaritGroupe.position.set(0, yAimante, zMesh);
    this.gabaritGroupe.scale.set(LARGEUR_19P_M + 0.014, hM, profM + 0.014);

    const couleurHex = valide ? '#10b981' : '#ec4899';
    (this.gabaritMesh.material as THREE.MeshBasicMaterial).color.set(couleurHex);
    (this.gabaritBordure.material as THREE.LineBasicMaterial).color.set(couleurHex);

    this.demanderRendu();
  };

  private surPointerUp = (ev: PointerEvent): void => {
    if (!this.dragActif || ev.pointerId !== this.dragActif.pointerId) {
      return;
    }

    const etat = this.dragActif;
    this.dragActif = null;
    this.gabaritGroupe.visible = false;
    this.controls.enabled = true;

    if (this.renderer.domElement.hasPointerCapture(ev.pointerId)) {
      this.renderer.domElement.releasePointerCapture(ev.pointerId);
    }

    if (!etat.enMouvement) {
      this.callbacks.onSelection(etat.eq.id);
      this.demanderRendu();
      return;
    }

    this.callbacks.onSelection(etat.eq.id);
    if (etat.valide && etat.uCible !== etat.eq.position) {
      this.callbacks.onDeplacer(etat.eq.id, etat.uCible);
    } else {
      // Remise à la position d'origine si la cible est déjà occupée
      const mesh = this.meshesParId.get(etat.eq.id);
      if (mesh) {
        mesh.position.y = this.positionYPourU(etat.eq.position, etat.eq.u);
      }
      this.demanderRendu();
    }
  };

  public detruire(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver.disconnect();
    this.controls.removeEventListener('change', this.demanderRendu);
    this.controls.dispose();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.surPointerDown);
    dom.removeEventListener('pointermove', this.surPointerMove);
    dom.removeEventListener('pointerup', this.surPointerUp);
    dom.removeEventListener('pointercancel', this.surPointerUp);

    this.viderGroupe(this.groupeCadre);
    this.viderGroupe(this.groupeEquipements);
    this.viderGroupe(this.gabaritGroupe);

    this.renderer.dispose();
    if (dom.parentElement) {
      dom.parentElement.removeChild(dom);
    }
  }
}
