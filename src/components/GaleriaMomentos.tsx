import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { type FotoMomento } from '../api/sobreMi';
import { optimizarCloudinary, recortarCloudinary } from '../imagenes';

/**
 * Galería tipo feed de Instagram: círculos con cada # arriba (como las historias destacadas) que
 * filtran una grilla cuadrada de 3 columnas. Al tocar una foto se abre en grande y se puede pasar a
 * la anterior o la siguiente dentro de la sección elegida.
 */
export const GaleriaMomentos = ({ fotos }: { fotos: FotoMomento[] }) => {
  const [filtro, setFiltro] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<number | null>(null);
  const visor = useRef<HTMLDialogElement>(null);

  // Las secciones salen de los # que usó Cande, en el orden de la primera foto de cada una.
  const secciones = [...new Set(fotos.map((f) => f.seccion))];
  const visibles = filtro ? fotos.filter((f) => f.seccion === filtro) : fotos;
  const actual = abierta !== null ? visibles[abierta] : null;

  useEffect(() => {
    const dialogo = visor.current;
    if (!dialogo) return;
    if (abierta !== null && !dialogo.open) dialogo.showModal();
    if (abierta === null && dialogo.open) dialogo.close();
  }, [abierta]);

  const mover = (paso: number) => setAbierta((i) => (i === null ? i : (i + paso + visibles.length) % visibles.length));

  const claseCirculo = (activo: boolean) =>
    `flex shrink-0 flex-col items-center gap-2 text-[13px] font-semibold cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#161616] rounded-xl ${activo ? 'text-[#161616] font-extrabold' : 'text-[#5d5a52]'}`;
  const claseAro = (activo: boolean) =>
    `h-[68px] w-[68px] rounded-full p-[3px] transition-colors md:h-[84px] md:w-[84px] ${activo ? 'bg-[#d7f250]' : 'bg-[#e3e1d9] hover:bg-[#c9c6bc]'}`;

  return (
    <>
      <div role="group" aria-label="Elegir sección de fotos" className="-mx-5 mt-8 flex gap-4 overflow-x-auto px-5 pb-2 pt-1 [scrollbar-width:none] md:mx-0 md:gap-6 md:px-0.5">
        <button type="button" aria-pressed={filtro === null} onClick={() => setFiltro(null)} className={claseCirculo(filtro === null)}>
          <span className={claseAro(filtro === null)}>
            <span className="grid h-full w-full place-items-center rounded-full border-[3px] border-[#FDFDF8] bg-[#161616] font-principal text-2xl font-bold text-[#d7f250] md:text-3xl">#</span>
          </span>
          todas
        </button>
        {secciones.map((seccion) => {
          const portada = fotos.find((f) => f.seccion === seccion)!;
          const activo = filtro === seccion;
          return (
            <button key={seccion} type="button" aria-pressed={activo} onClick={() => setFiltro(seccion)} className={claseCirculo(activo)}>
              <span className={claseAro(activo)}>
                <img src={recortarCloudinary(portada.imagenUrl, 200)} alt="" className="h-full w-full rounded-full border-[3px] border-[#FDFDF8] object-cover" />
              </span>
              #{seccion}
            </button>
          );
        })}
      </div>

      <ul className="mt-6 grid grid-cols-3 gap-[3px] border-t border-[#e3e1d9] pt-6 md:gap-1.5">
        {visibles.map((foto, i) => (
          <li key={foto.id}>
            <button
              type="button"
              onClick={() => setAbierta(i)}
              aria-label={`Ver foto${foto.texto ? `: ${foto.texto}` : ''} (#${foto.seccion})`}
              className="group relative block aspect-square w-full overflow-hidden rounded-[4px] bg-[#d9d6cc] cursor-zoom-in focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#161616] md:rounded-lg"
            >
              <img src={recortarCloudinary(foto.imagenUrl, 600)} alt={foto.texto ?? `Foto de #${foto.seccion}`} loading="lazy" className="h-full w-full object-cover" />
              <span className="absolute inset-0 hidden flex-col justify-end gap-1 bg-[linear-gradient(0deg,rgba(17,17,17,.75),transparent_60%)] p-3.5 text-left text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 md:flex">
                {foto.texto && <b className="text-sm font-semibold">{foto.texto}</b>}
                <span className="text-[13px] font-bold text-[#d7f250]">#{foto.seccion}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {/* Visor: la foto entera, sin recorte */}
      <dialog
        ref={visor}
        aria-label="Foto en grande"
        onClose={() => setAbierta(null)}
        onClick={(e) => { if (e.target === e.currentTarget) setAbierta(null); }}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') mover(1); if (e.key === 'ArrowLeft') mover(-1); }}
        className="m-auto max-h-[92vh] max-w-[min(92vw,1100px)] overflow-visible bg-transparent p-0 backdrop:bg-[#111]/90"
      >
        {actual && (
          <>
            <img src={optimizarCloudinary(actual.imagenUrl, 1600)} alt={actual.texto ?? `Foto de #${actual.seccion}`} className="mx-auto block max-h-[80vh] max-w-[min(92vw,1100px)] rounded-[18px]" />
            <p className="mt-3.5 text-center text-[15px] text-[#e9e7df]">
              {actual.texto && <>{actual.texto} · </>}<span className="font-bold text-[#d7f250]">#{actual.seccion}</span>
            </p>
            <button type="button" onClick={() => setAbierta(null)} aria-label="Cerrar" className="fixed right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-[#FDFDF8] text-[#161616] cursor-pointer">
              <X size={22} />
            </button>
            {visibles.length > 1 && (
              <>
                <button type="button" onClick={() => mover(-1)} aria-label="Foto anterior" className="fixed bottom-6 left-5 grid h-13 w-13 place-items-center rounded-full bg-[#161616] text-white transition-colors hover:bg-[#d7f250] hover:text-[#161616] md:bottom-auto md:top-1/2 md:-translate-y-1/2 cursor-pointer">
                  <ChevronLeft size={22} />
                </button>
                <button type="button" onClick={() => mover(1)} aria-label="Foto siguiente" className="fixed bottom-6 right-5 grid h-13 w-13 place-items-center rounded-full bg-[#161616] text-white transition-colors hover:bg-[#d7f250] hover:text-[#161616] md:bottom-auto md:top-1/2 md:-translate-y-1/2 cursor-pointer">
                  <ChevronRight size={22} />
                </button>
              </>
            )}
          </>
        )}
      </dialog>
    </>
  );
};
