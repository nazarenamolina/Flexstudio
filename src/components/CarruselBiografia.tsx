import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { recortarCloudinary } from '../imagenes';

const SEGUNDOS_POR_FOTO = 4.5;

/**
 * Fotos de la biografía que pasan solas y sin fin, con un fundido entre una y otra. Se frena al
 * pasar el mouse, y quien tiene activado "reducir movimiento" ve una por vez sin que cambien solas.
 */
export const CarruselBiografia = ({ fotos }: { fotos: string[] }) => {
  const [actual, setActual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const total = fotos.length;

  useEffect(() => {
    if (total < 2 || pausado || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const temporizador = window.setTimeout(() => setActual((i) => (i + 1) % total), SEGUNDOS_POR_FOTO * 1000);
    return () => window.clearTimeout(temporizador);
  }, [actual, total, pausado]);

  // Si Cande borra fotos y el índice queda fuera de la lista, se vuelve a la primera.
  const indice = actual < total ? actual : 0;

  // Se pasa de foto deslizando el dedo o arrastrando con el mouse; el desplazamiento vertical de la
  // página sigue igual (si el navegador se queda con el gesto para desplazar, llega pointercancel).
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const alSoltar = (e: PointerEvent<HTMLDivElement>) => {
    const desde = inicio.current;
    inicio.current = null;
    if (!desde || total < 2) return;
    const dx = e.clientX - desde.x;
    const dy = e.clientY - desde.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    setActual((dx < 0 ? indice + 1 : indice - 1 + total) % total);
  };

  return (
    <div
      className={`relative aspect-[4/5] touch-pan-y select-none overflow-hidden rounded-[22px] bg-[#d9d6cc] shadow-[0_24px_60px_-20px_rgba(22,22,22,.35)] ${total > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onPointerDown={(e) => { if (e.button === 0) inicio.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={alSoltar}
      onPointerCancel={() => { inicio.current = null; }}
      aria-roledescription={total > 1 ? 'carrusel' : undefined}
    >
      {fotos.map((foto, i) => (
        <img
          key={`${foto}-${i}`}
          src={recortarCloudinary(foto, 900, '4:5')}
          alt={i === indice ? 'Cande Imbaud entrenando' : ''}
          aria-hidden={i !== indice}
          loading={i === 0 ? 'eager' : 'lazy'}
          draggable={false}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-out ${i === indice ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}

      {total > 1 && (
        <div className="absolute right-5 bottom-6 z-10 flex gap-1.5">
          {fotos.map((foto, i) => (
            <button
              key={`punto-${foto}-${i}`}
              type="button"
              onClick={() => setActual(i)}
              aria-label={`Ver foto ${i + 1} de ${total}`}
              aria-current={i === indice ? 'true' : undefined}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${i === indice ? 'w-6 bg-[#d7f250]' : 'w-1.5 bg-white/60 hover:bg-white'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
