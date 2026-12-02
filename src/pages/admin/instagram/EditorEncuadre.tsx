import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Loader2, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import type { FotoInstagram } from '../../../api/instagram';
import { optimizarCloudinary } from '../../../imagenes';
import { parteVisible, type Encuadre, type LugarMosaico } from '../../../mosaicoInstagram';

interface Props {
  foto: FotoInstagram;
  lugar: LugarMosaico;
  guardando: boolean;
  /** Mientras se mueve: el mosaico lo muestra en vivo. null = automático. */
  onCambio: (encuadre: Encuadre | null) => void;
  /** null = volver al encuadre automático. */
  onGuardar: (encuadre: Encuadre | null) => void;
}

const ZOOM_MAXIMO = 3;
const limitar = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n));
const CENTRO: Encuadre = { x: 50, y: 50, zoom: 1 };

/**
 * Editor del encuadre: muestra la foto entera y un recuadro con la parte que se ve en su lugar del
 * mosaico. El recuadro se arrastra (o se mueve con las flechas) y se agranda o achica con el zoom.
 * El resultado se ve en vivo en la vista previa del mosaico.
 */
export const EditorEncuadre = ({ foto, lugar, guardando, onCambio, onGuardar }: Props) => {
  const caja = useRef<HTMLDivElement>(null);
  const inicio = useRef<{ px: number; py: number; enc: Encuadre } | null>(null);
  const guardado: Encuadre | null = foto.encuadreX !== null && foto.encuadreY !== null
    ? { x: foto.encuadreX, y: foto.encuadreY, zoom: foto.encuadreZoom ?? 1 } : null;
  const [enc, setEnc] = useState<Encuadre | null>(guardado);
  const [arrastrando, setArrastrando] = useState(false);

  useEffect(() => { onCambio(enc); }, [enc]); // eslint-disable-line react-hooks/exhaustive-deps

  // En automático, el recuadro es una guía centrada (el recorte real lo decide Cloudinary).
  const visible = parteVisible(foto, lugar, enc ?? CENTRO);

  const empezar = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const actual = enc ?? CENTRO;
    inicio.current = { px: e.clientX, py: e.clientY, enc: actual };
    setEnc(actual);
    setArrastrando(true);
  };

  const mover = (e: PointerEvent<HTMLDivElement>) => {
    const rect = caja.current?.getBoundingClientRect();
    if (!inicio.current || !rect) return;
    const { px, py, enc: desde } = inicio.current;
    const parte = parteVisible(foto, lugar, desde);
    // Lo que el recuadro puede recorrer, en píxeles de la caja.
    const recorridoX = (1 - parte.ancho) * rect.width;
    const recorridoY = (1 - parte.alto) * rect.height;
    setEnc({
      ...desde,
      x: recorridoX > 1 ? limitar(desde.x + ((e.clientX - px) / recorridoX) * 100) : desde.x,
      y: recorridoY > 1 ? limitar(desde.y + ((e.clientY - py) / recorridoY) * 100) : desde.y,
    });
  };

  const terminar = () => { inicio.current = null; setArrastrando(false); };

  const teclas = (e: KeyboardEvent<HTMLDivElement>) => {
    const paso = e.shiftKey ? 10 : 2;
    const delta = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[e.key];
    if (!delta) return;
    e.preventDefault();
    const actual = enc ?? CENTRO;
    setEnc({ ...actual, x: limitar(actual.x + delta[0]), y: limitar(actual.y + delta[1]) });
  };

  const cambiarZoom = (zoom: number) => setEnc({ ...(enc ?? CENTRO), zoom: limitar(Math.round(zoom * 100) / 100, 1, ZOOM_MAXIMO) });

  const cambio = JSON.stringify(enc) !== JSON.stringify(guardado);
  const zoom = enc?.zoom ?? 1;

  return (
    <div>
      {/* Foto entera; lo de afuera del recuadro queda oscuro. */}
      <div className="flex h-[200px] items-center justify-center rounded-xl bg-black/40 p-2">
        <div
          ref={caja}
          role="group"
          tabIndex={0}
          aria-label="Encuadre de la foto: arrastrá el recuadro o usá las flechas para elegir qué parte se ve"
          onPointerDown={empezar}
          onPointerMove={mover}
          onPointerUp={terminar}
          onPointerCancel={terminar}
          onKeyDown={teclas}
          className={`relative overflow-hidden rounded-lg select-none touch-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#d7f250] ${arrastrando ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          <img src={optimizarCloudinary(foto.imagenUrl, 600)} alt="" draggable={false} className="block max-h-[184px] max-w-full w-auto h-auto pointer-events-none" />
          <span
            className={`pointer-events-none absolute rounded-md border-2 border-[#d7f250] shadow-[0_0_0_9999px_rgba(0,0,0,0.62)] ${enc ? '' : 'border-dashed'}`}
            style={{ left: `${visible.izquierda * 100}%`, top: `${visible.arriba * 100}%`, width: `${visible.ancho * 100}%`, height: `${visible.alto * 100}%` }}
          />
        </div>
      </div>

      {/* Zoom */}
      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={() => cambiarZoom(zoom - 0.25)} disabled={zoom <= 1} aria-label="Alejar" className="text-gray-400 hover:text-white disabled:opacity-30 cursor-pointer"><ZoomOut size={18} /></button>
        <input type="range" min={1} max={ZOOM_MAXIMO} step={0.05} value={zoom} aria-label="Zoom"
          onChange={(e) => cambiarZoom(Number(e.target.value))}
          className="h-1.5 flex-1 cursor-pointer accent-[#d7f250]" />
        <button type="button" onClick={() => cambiarZoom(zoom + 0.25)} disabled={zoom >= ZOOM_MAXIMO} aria-label="Acercar" className="text-gray-400 hover:text-white disabled:opacity-30 cursor-pointer"><ZoomIn size={18} /></button>
        <span className="w-10 text-right text-xs font-bold tabular-nums text-gray-300">{zoom.toFixed(1)}x</span>
      </div>

      <p className="mt-2 text-xs text-gray-400">
        {enc === null
          ? 'Automático: centra en la persona. Arrastrá el recuadro o usá el zoom para elegir vos.'
          : 'Lo que queda dentro del recuadro es lo que se ve en el inicio.'}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <button type="button" disabled={!cambio || guardando} onClick={() => onGuardar(enc)}
          className="flex items-center justify-center gap-2 rounded-full bg-[#d7f250] px-3 py-2.5 text-[11px] font-black uppercase tracking-wider sm:px-4 sm:tracking-widest text-[#131313] transition-colors hover:bg-[#c4dd46] disabled:opacity-40 disabled:pointer-events-none cursor-pointer">
          {guardando && <Loader2 size={14} className="animate-spin" />} Guardar<span className="hidden sm:inline"> encuadre</span>
        </button>
        <button type="button" disabled={(enc === null && guardado === null) || guardando}
          onClick={() => { setEnc(null); if (guardado) onGuardar(null); }}
          className="flex items-center justify-center gap-2 rounded-full border border-white/20 px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider sm:px-4 sm:tracking-widest text-white transition-colors hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer">
          <Sparkles size={14} /> Automático
        </button>
      </div>
    </div>
  );
};
