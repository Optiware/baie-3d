import { useEffect, useState } from 'react';

interface Props {
  id: string;
  label: string;
  valeur: string | number;
  min?: number;
  step?: number;
  large?: boolean;
  onValider: (valeur: string) => void;
}

/**
 * Champ enregistré à la sortie ou avec Entrée, pas à chaque touche :
 * on peut effacer et retaper une valeur, et Ctrl+Z annule la saisie entière.
 */
export function ChampValide({ id, label, valeur, min, step, large, onValider }: Props) {
  const [saisie, setSaisie] = useState(String(valeur));

  useEffect(() => setSaisie(String(valeur)), [valeur]);

  const valider = () => {
    const texte = saisie.trim();
    const nombre = Number(texte);
    const correct =
      texte !== '' && (typeof valeur === 'string' || (Number.isFinite(nombre) && nombre >= (min ?? 0)));
    if (!correct) {
      setSaisie(String(valeur));
    } else if (texte !== String(valeur)) {
      onValider(texte);
    }
  };

  return (
    <div className={large ? 'champ champ-large' : 'champ'}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={typeof valeur === 'number' ? 'number' : 'text'}
        min={min}
        step={step}
        value={saisie}
        onChange={(e) => setSaisie(e.target.value)}
        onBlur={valider}
        onKeyDown={(e) => e.key === 'Enter' && valider()}
      />
    </div>
  );
}
