import type { ChangeEvent, ReactNode } from 'react';
import { Film, Image as ImageIcon, Library, Trash2 } from 'lucide-react';
import { optimizarCloudinary } from '../imagenes';

type Imagen = 'imagenTarjeta' | 'imagenHero';
type Archivo = Imagen | 'videoMuestra';
type Quitar = 'tarjeta' | 'hero' | 'video';

interface Props {
  /** URL para la vista previa (la guardada o la nueva elegida). Null: sin imagen. */
  vistaTarjeta: string | null;
  vistaHero: string | null;
  /** Nombre del video nuevo elegido, si hay. */
  videoNuevo: string | null;
  /** Ya tiene un video de muestra guardado. */
  tieneVideo: boolean;
  onArchivo: (e: ChangeEvent<HTMLInputElement>, tipo: Archivo) => void;
  onGaleria: (tipo: Imagen) => void;
  onQuitar: (tipo: Quitar) => void;
  className?: string;
  /** Lo que va al final de la card, separado por una línea (por ejemplo, los botones de guardar). */
  pie?: ReactNode;
}

/**
 * Imagen de tarjeta, imagen principal y video de muestra de una categoría, en tres cuadros chicos.
 * Lo usan las páginas de nueva categoría y de edición.
 */
export const MultimediaCategoria = ({ vistaTarjeta, vistaHero, videoNuevo, tieneVideo, onArchivo, onGaleria, onQuitar, className = '', pie }: Props) => {
  const imagenes = [
    { campo: 'imagenTarjeta' as const, quitar: 'tarjeta' as const, etiqueta: 'Tarjeta', ayuda: 'Inicio y catálogo', vista: vistaTarjeta, ancho: 600 },
    { campo: 'imagenHero' as const, quitar: 'hero' as const, etiqueta: 'Principal', ayuda: 'Fondo de la clase', vista: vistaHero, ancho: 800 },
  ];
  const hayVideo = tieneVideo || !!videoNuevo;

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <h3 className="text-sm font-bold text-white">Imágenes y video de muestra</h3>
      <div className="grid grid-cols-3 gap-3">
        {imagenes.map(({ campo, quitar, etiqueta, ayuda, vista, ancho }) => (
          <div key={campo} className="flex flex-col gap-1.5">
            <div className="relative aspect-[4/5] border-2 border-dashed border-gray-700 hover:border-[#d7f250] rounded-xl flex flex-col items-center justify-center transition-colors bg-[#0a0a0a] overflow-hidden group cursor-pointer">
              <input type="file" accept="image/*" aria-label={`Elegir la imagen ${etiqueta.toLowerCase()}`} onChange={(e) => onArchivo(e, campo)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
              {vista && (
                <>
                  <img src={optimizarCloudinary(vista, ancho)} alt={`Vista previa de la imagen ${etiqueta.toLowerCase()}`} className="absolute inset-0 w-full h-full object-cover opacity-70" />
                  <button aria-label={`Quitar la imagen ${etiqueta.toLowerCase()}`} title="Quitar"
                    type="button"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); onQuitar(quitar); }}
                    className="absolute top-1.5 right-1.5 z-30 p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              )}
              <div className="z-0 flex flex-col items-center pointer-events-none">
                <ImageIcon className="h-6 w-6 mb-1 text-white" />
                <span className="text-[11px] font-medium text-white drop-shadow-md">{vista ? 'Cambiar' : 'Subir'}</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-bold text-gray-300">{etiqueta}</span>
              <button type="button" onClick={() => onGaleria(campo)} title="Elegir de la galería" className="flex items-center gap-1 text-[11px] font-bold text-[#d7f250] hover:text-white transition-colors cursor-pointer">
                <Library size={12} /> Galería
              </button>
            </div>
            <span className="text-[11px] text-gray-500 -mt-1">{ayuda}</span>
          </div>
        ))}

        <div className="flex flex-col gap-1.5">
          <div className="relative aspect-[4/5] border-2 border-dashed border-gray-700 hover:border-[#d7f250] rounded-xl flex flex-col items-center justify-center transition-colors bg-[#0a0a0a] group cursor-pointer">
            <input type="file" accept="video/*" aria-label="Elegir el video de muestra" onChange={(e) => onArchivo(e, 'videoMuestra')} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
            {hayVideo && (
              <button aria-label="Quitar el video de muestra" title="Quitar"
                type="button"
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); onQuitar('video'); }}
                className="absolute top-1.5 right-1.5 z-30 p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={14} />
              </button>
            )}
            <Film className={`h-6 w-6 mb-1 ${hayVideo ? 'text-[#d7f250]' : 'text-gray-500'}`} />
            <span className={`text-[11px] font-medium px-2 truncate w-full text-center ${hayVideo ? 'text-[#d7f250]' : 'text-gray-500'}`}>
              {videoNuevo ?? (tieneVideo ? '✓ Tiene video' : 'Subir video')}
            </span>
          </div>
          <span className="text-xs font-bold text-gray-300">Muestra</span>
          <span className="text-[11px] text-gray-500 -mt-1">Se sube al guardar</span>
        </div>
      </div>
      {pie && <div className="mt-2 border-t border-neutral-800 pt-4">{pie}</div>}
    </div>
  );
};
