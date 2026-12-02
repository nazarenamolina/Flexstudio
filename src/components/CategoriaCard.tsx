import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit2, Trash2, ChevronDown, ChevronUp, Eye, ImageOff, VideoOff } from 'lucide-react';
import { type Categoria } from '../api/categoria';
import { optimizarCloudinary } from '../imagenes';
import { tituloVisible } from '../titulos';
import { formatearPrecio } from '../precios';

interface Props {
    categoria: Categoria;
    viewMode: 'grid' | 'list';
    onEdit: (id: string) => void;
    onDelete: (id: string, titulo: string) => void;
}

export const CategoriaCard = ({ categoria, viewMode, onEdit, onDelete }: Props) => {
    const [expanded, setExpanded] = useState(false);
    const navigate = useNavigate();
    const isGrid = viewMode === 'grid';
    const tituloMostrar = tituloVisible(categoria.titulo);
    const cantidadVideos = categoria.cantidadVideos || 0;
    const descripcion = categoria.descripcionCard || 'Sin descripción.';
    const imagen = categoria.imagenTarjeta || categoria.imagenHero;
    const meses = [...(categoria.modulos ?? [])].sort((a, b) => a.numero - b.numero);
    const precioMes1 = Number(meses[0]?.precioArs) > 0 ? formatearPrecio(Number(meses[0].precioArs), 'ARS') : null;
    // Lo que hay que saber de un vistazo: cuánto contenido tiene y desde cuánto se vende.
    const resumen = [
        `${meses.length} ${meses.length === 1 ? 'módulo' : 'módulos'}`,
        `${cantidadVideos} ${cantidadVideos === 1 ? 'video' : 'videos'}`,
        precioMes1 ? `Módulo 1: ${precioMes1}` : null,
    ].filter(Boolean).join(' · ');

    return (
        <div onClick={() => onEdit(categoria.id)} className={`relative rounded-2xl overflow-hidden group cursor-pointer bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-white/5 hover:border-[#d7f250]/40 hover:shadow-[0_0_20px_rgba(215,242,80,0.08)] transition-all duration-300 ease-out ${isGrid ? 'flex flex-col h-[210px]': 'flex flex-row sm:h-[120px] sm:max-h-[120px]'}`}
        >
            {/* IMAGEN — Solo visible en grid o desktop */}
            {isGrid && imagen && (
                <div className="absolute inset-0 overflow-hidden">
                    <div
                        className="w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-110 opacity-60"
                        style={{ backgroundImage: `url(${optimizarCloudinary(imagen, 600)})` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f0f] via-[#0f0f0f]/70 to-transparent" />
                </div>
            )}

            {/* Imagen en desktop list view */}
            {!isGrid && (
                <div className="hidden sm:flex relative w-48 h-full overflow-hidden shrink-0 items-center justify-center bg-white/[0.03]">
                    {imagen ? (
                        <div
                            className="w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-110 opacity-70"
                            style={{ backgroundImage: `url(${optimizarCloudinary(imagen, 400)})` }}
                        />
                    ) : (
                        <ImageOff size={22} className="text-white/15" aria-hidden="true" />
                    )}
                </div>
            )}

            {/* CONTENIDO */}
            <div className={`relative z-10 flex-1 flex ${isGrid ? 'flex-col justify-end p-5' : 'flex-row items-center px-4 min-w-0 gap-3'}`}>
                {/* TEXTOS Y BADGES */}
                <div className={`flex flex-col justify-center flex-1 min-w-0 ${isGrid ? '' : 'py-3 sm:py-0'}`}>
                    {/* BADGES */}
                    {/* Avisos: lo que le falta para venderse bien. */}
                    {(cantidadVideos === 0 || !imagen) && (
                        <div className={`flex flex-wrap items-center gap-1.5 ${isGrid ? 'mb-auto' : 'mb-1.5'}`}>
                            {cantidadVideos === 0 && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                                    <VideoOff size={11} aria-hidden="true" /> Sin videos
                                </span>
                            )}
                            {!imagen && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-gray-300 text-[10px] font-bold uppercase tracking-wider">
                                    <ImageOff size={11} aria-hidden="true" /> Sin imagen
                                </span>
                            )}
                        </div>
                    )}

                    {/* TITULO */}
                    <h3 title={tituloMostrar} className={`${isGrid ? 'text-xl sm:text-2xl mt-auto line-clamp-2' : 'text-base sm:text-xl font-bold truncate'} text-white uppercase font-principal leading-tight pr-2 group-hover:text-[#d7f250] transition-colors duration-200`}>{tituloMostrar}</h3>

                    {/* DESCRIPCIÓN */}
                    {isGrid ? (
                        <p className="text-white/50 text-xs mt-1 truncate group-hover:text-white/60 transition-colors">
                            {resumen}
                        </p>
                    ) : (
                        <div className="mt-1">
                            <p className="text-white/50 text-xs truncate">{resumen}</p>
                            {/* Desktop: siempre visible */}
                            <p className="hidden sm:block text-white/40 text-xs truncate group-hover:text-white/50 transition-colors">
                                {descripcion}
                            </p>

                            {/* Móvil: colapsable */}
                            <div className="sm:hidden">
                                <p className={`text-white/40 wrap-break-word text-[10px] leading-relaxed transition-all duration-300 group-hover:text-white/50 ${expanded ? '' : 'line-clamp-2'}`}>{descripcion}</p>

                                {descripcion !== 'Sin descripción.' && (
                                    <button
                                        onClick={(e) => { e.stopPropagation(); e.preventDefault(); setExpanded(!expanded); }}
                                        className="flex items-center gap-0.5 text-[#d7f250]/80 hover:text-[#d7f250] text-[10px] font-semibold mt-1 transition-colors"
                                    >
                                        {expanded ? (
                                            <>Ocultar <ChevronUp size={11} /></>
                                        ) : (
                                            <>Ver más <ChevronDown size={11} /></>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* BOTONES ACCIÓN */}
                <div className={`flex items-center gap-2 shrink-0 ${isGrid ? 'mt-3' : ''}`}>
                    <button aria-label={`Ver los videos de ${tituloMostrar}`} title={`Ver los videos de ${tituloMostrar}`}
                        onClick={(e) => { e.stopPropagation(); navigate(`/mis-clases/${categoria.id}`); }}
                        className="
              p-2 sm:p-2.5 rounded-xl
              bg-white/5 border border-white/10
              text-white/70 hover:text-black
              hover:bg-[#d7f250] hover:border-[#d7f250]
              hover:shadow-[0_0_12px_rgba(215,242,80,0.3)]
              transition-all duration-200
            "
                    >
                        <Eye size={13} className="sm:w-[14px] sm:h-[14px]" />
                    </button>
                    <button aria-label={`Editar ${tituloMostrar}`} title={`Editar ${tituloMostrar}`}
                        onClick={(e) => { e.stopPropagation(); onEdit(categoria.id); }}
                        className="
              p-2 sm:p-2.5 rounded-xl
              bg-white/5 border border-white/10
              text-white/70 hover:text-black
              hover:bg-[#d7f250] hover:border-[#d7f250]
              hover:shadow-[0_0_12px_rgba(215,242,80,0.3)]
              transition-all duration-200
            "
                    >
                        <Edit2 size={13} className="sm:w-[14px] sm:h-[14px]" />
                    </button>
                    <button aria-label={`Dar de baja ${tituloMostrar}`} title={`Dar de baja ${tituloMostrar}`}
                        onClick={(e) => { e.stopPropagation(); onDelete(categoria.id, tituloMostrar); }}
                        className="
              p-2 sm:p-2.5 rounded-xl
              bg-white/5 border border-white/10
              text-white/70 hover:text-white
              hover:bg-red-500/90 hover:border-red-500
              hover:shadow-[0_0_12px_rgba(239,68,68,0.3)]
              transition-all duration-200
            "
                    >
                        <Trash2 size={13} className="sm:w-[14px] sm:h-[14px]" />
                    </button>
                </div>
            </div>
        </div>
    );
};
