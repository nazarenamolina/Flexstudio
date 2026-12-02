import type { CSSProperties } from 'react';
import { optimizarCloudinary, recortarCloudinary } from './imagenes';
import { FOTOS_EN_EL_HOME, type FotoInstagram } from './api/instagram';

/**
 * Lugares del mosaico "En clase": g = grande, a = alto y angosto, c1..c5 = chicos.
 * Las posiciones están en index.css (.mosaico-con-alta / .mosaico-sin-alta).
 */
export type LugarMosaico = 'g' | 'a' | 'c1' | 'c2' | 'c3' | 'c4' | 'c5';

/** Lo que el mosaico necesita de cada foto (las de Instagram y las de muestra). */
export type FotoMosaico = Pick<FotoInstagram, 'id' | 'imagenUrl' | 'enlace' | 'texto' | 'ancho' | 'alto' | 'encuadreX' | 'encuadreY' | 'encuadreZoom'> & { muestra?: boolean };

/** Encuadre elegido a mano: punto de 0 a 100 (como object-position) y acercamiento desde 1. */
export interface Encuadre { x: number; y: number; zoom: number }

/** Forma real (ancho:alto) de cada lugar en la página de escritorio. */
const FORMA: Record<'g' | 'a' | 'c', { ar: string; proporcion: number }> = {
  g: { ar: '6:5', proporcion: 6 / 5 },
  a: { ar: '3:5', proporcion: 3 / 5 },
  c: { ar: '6:5', proporcion: 6 / 5 },
};
export const formaDe = (lugar: LugarMosaico) => FORMA[lugar[0] as 'g' | 'a' | 'c'];
export const NOMBRE_LUGAR = { g: 'Lugar grande', a: 'Lugar alto', c: 'Lugar chico' } as const;
export const nombreLugar = (lugar: LugarMosaico) => NOMBRE_LUGAR[lugar[0] as 'g' | 'a' | 'c'];

/** Ancho / alto. Las fotos sin medidas se toman como cuadradas. */
export const proporcionFoto = (f: Pick<FotoMosaico, 'ancho' | 'alto'>) => (f.ancho && f.alto ? f.ancho / f.alto : 1);
export const esVertical = (f: Pick<FotoMosaico, 'ancho' | 'alto'>) => proporcionFoto(f) < 0.9;
export const esHorizontal = (f: Pick<FotoMosaico, 'ancho' | 'alto'>) => proporcionFoto(f) > 1.15;

const INSTAGRAM = 'https://www.instagram.com/flex_studioc';
const MUESTRA = (n: number, ruta: string, encuadre: [number, number] | null = null): FotoMosaico => ({
  id: `muestra-${n}`, imagenUrl: `https://res.cloudinary.com/dmp7mcwie/image/upload/${ruta}`, enlace: INSTAGRAM, texto: null,
  ancho: null, alto: null, encuadreX: encuadre?.[0] ?? null, encuadreY: encuadre?.[1] ?? null, encuadreZoom: null, muestra: true,
});
/** Fotos de muestra mientras Cande no elija publicaciones (o elija menos de 6). Se repiten con otro encuadre. */
export const MUESTRAS: FotoMosaico[] = [
  MUESTRA(1, 'v1791730474/bio-cande_fjzalb.webp'),
  MUESTRA(2, 'v1774312483/Banner_jntyks.png', [0, 50]),
  MUESTRA(3, 'v1774312494/QuienSoy_ssu4xv.png', [100, 50]),
  MUESTRA(4, 'v1791730474/bio-cande_fjzalb.webp', [50, 20]),
  MUESTRA(5, 'v1774312483/Banner_jntyks.png', [100, 50]),
  MUESTRA(6, 'v1791730474/bio-cande_fjzalb.webp', [50, 100]),
];

/** Las primeras 6 elegidas, completando con muestras si faltan. */
export const fotosDelMosaico = (elegidas: FotoMosaico[]) => {
  const primeras = elegidas.slice(0, FOTOS_EN_EL_HOME);
  return [...primeras, ...MUESTRAS.slice(primeras.length)];
};

/**
 * Pone cada foto donde mejor entra, respetando el orden de Cande:
 * 1. Si hay alguna foto vertical, la más vertical va al lugar alto. Si no hay, se usa el diseño sin lugar alto.
 * 2. El lugar grande es para la primera foto que no sea horizontal.
 * 3. El resto sigue el orden en los lugares chicos (las horizontales pierden poco ahí).
 */
export function acomodarMosaico<T extends FotoMosaico>(fotos: T[]) {
  const alta = fotos.filter(esVertical).sort((a, b) => proporcionFoto(a) - proporcionFoto(b))[0];
  let resto = fotos.filter((f) => f !== alta);
  const grande = resto.find((f) => !esHorizontal(f)) ?? resto[0];
  resto = resto.filter((f) => f !== grande);
  const chicos: LugarMosaico[] = alta ? ['c1', 'c2', 'c3', 'c4'] : ['c1', 'c2', 'c3', 'c4', 'c5'];
  const lugares: { foto: T; lugar: LugarMosaico }[] = [
    ...(grande ? [{ foto: grande, lugar: 'g' as const }] : []),
    ...(alta ? [{ foto: alta, lugar: 'a' as const }] : []),
    ...resto.slice(0, chicos.length).map((foto, i) => ({ foto, lugar: chicos[i] })),
  ];
  return { conAlta: !!alta, lugares };
}

/**
 * Imagen de una foto en su lugar (para un <img> con object-fit: cover que llena el lugar).
 * Automático: Cloudinary recorta con la forma del lugar, centrando en la persona.
 * A mano: la foto entera corrida al punto elegido y acercada desde ese mismo punto, así el
 * resultado no depende de que el lugar sea un poco más ancho o más alto (celular o computadora).
 */
export function imagenFoto(f: FotoMosaico, lugar: LugarMosaico, escala = 1): { src: string; style: CSSProperties } {
  const grande = lugar === 'g';
  if (f.encuadreX === null || f.encuadreY === null) {
    return { src: recortarCloudinary(f.imagenUrl, Math.round((grande ? 1200 : 640) * escala), formaDe(lugar).ar), style: { objectPosition: 'center' } };
  }
  const zoom = f.encuadreZoom ?? 1;
  // Al cubrir un lugar alto, una foto horizontal se ve mucho más ancha que el lugar: se pide más grande.
  const ancho = Math.round((grande ? 1600 : lugar === 'a' ? 1400 : 900) * escala * Math.min(zoom, 2));
  const punto = `${f.encuadreX}% ${f.encuadreY}%`;
  return {
    src: optimizarCloudinary(f.imagenUrl, ancho),
    style: { objectPosition: punto, transformOrigin: punto, transform: zoom > 1 ? `scale(${zoom})` : undefined },
  };
}

/** Parte de la foto que se ve en el lugar, en fracciones de la foto (para dibujar el recuadro del editor). */
export function parteVisible(f: Pick<FotoMosaico, 'ancho' | 'alto'>, lugar: LugarMosaico, { x, y, zoom }: Encuadre) {
  const r = proporcionFoto(f), forma = formaDe(lugar).proporcion;
  const ancho = (r > forma ? forma / r : 1) / zoom;
  const alto = (r > forma ? 1 : r / forma) / zoom;
  return { ancho, alto, izquierda: (1 - ancho) * (x / 100), arriba: (1 - alto) * (y / 100) };
}
