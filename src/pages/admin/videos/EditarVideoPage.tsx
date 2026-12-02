import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, Save, Image as ImageIcon, Loader2, Library, Trash2, Film, X } from 'lucide-react';
import { useSubidasStore } from '../../../store/subidasStore';
import { useEditarVideo } from '../../../hooks/useEditarVideo';
import { GaleriaModal } from '../../../components/GaleriaModal';
import { tituloVisible } from '../../../titulos';
import { nombreModuloAdmin } from '../../../modulos';
import { campoAdmin } from '../../../estilosAdmin';

import { SelectAdmin } from '../../../components/SelectAdmin';
const labelClass = "block text-sm font-bold text-gray-400 mb-2";
const tarjetaClass = "bg-[#1a1a1a] p-5 md:p-6 rounded-[24px] border border-neutral-800 shadow-sm";
const recuadroArchivo = "relative aspect-video w-full border-2 border-dashed border-gray-700 hover:border-[#d7f250] rounded-xl flex flex-col items-center justify-center transition-colors bg-[#0a0a0a] overflow-hidden group cursor-pointer";

export const EditarVideoPage = () => {
  const { register, watch, setValue, handleSubmit, errors, isSubmitting, cargando, categorias, archivoImagen, imagenActual, handleImageChange, handleSelectFromGallery, handleEliminarMiniaturaNueva, navigate, archivoVideo, handleVideoChange, quitarArchivoVideo, estado } = useEditarVideo();
  const { id } = useParams();
  const subidaEnCurso = useSubidasStore((s) => s.subidas.some((x) => x.idVideo === id && (x.estado === 'subiendo' || x.estado === 'pausada')));
  const [isGaleriaOpen, setIsGaleriaOpen] = useState(false);
  const inputClass = campoAdmin;
  const getPreviewUrl = (archivoNuevo: File | string | null, fotoActual: string) => {
    if (archivoNuevo) {
      return typeof archivoNuevo === 'string' ? archivoNuevo : URL.createObjectURL(archivoNuevo);
    }
    return fotoActual;
  };

  if (cargando) {
    return <div className="w-full h-full flex items-center justify-center text-[#d7f250]"><Loader2 className="w-10 h-10 animate-spin" /></div>;
  }

  const miniatura = getPreviewUrl(archivoImagen, imagenActual);
  const modulos = categorias.find((cat) => cat.id === watch('idCategoria'))?.modulos ?? [];

  return (
    <div className="w-full h-full flex flex-col font-sans overflow-y-auto custom-scrollbar pr-2 pb-6">

      <GaleriaModal
        isOpen={isGaleriaOpen}
        onClose={() => setIsGaleriaOpen(false)}
        onSelectImagen={(url) => handleSelectFromGallery(url)}
      />

      <div className="flex items-center gap-4 mb-6 shrink-0">
        <button aria-label="Volver a videos" title="Volver a videos" onClick={() => navigate('/admin/videos')} type="button" disabled={isSubmitting} className="p-2 bg-[#d7f250] rounded-full text-[#131313] transition-colors disabled:opacity-50 cursor-pointer">
          <ArrowLeft size={24} />
        </button>
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Editar Video</h1>
          <p className="text-gray-400 text-sm truncate">{watch('titulo')?.trim() || 'Sin título'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-[1fr_440px] gap-5">

        {/* DATOS DE LA CLASE */}
        <div className={`${tarjetaClass} flex flex-col gap-4`}>
          <div>
            <label htmlFor="video-titulo" className={labelClass}>Título del video *</label>
            <input id="video-titulo" type="text" {...register('titulo', { required: 'Obligatorio' })} className={inputClass} />
            {errors.titulo && <span className="text-red-500 text-xs mt-1">{errors.titulo.message}</span>}
          </div>

          <div className="flex flex-1 flex-col">
            <label htmlFor="video-descripcion" className={labelClass}>Descripción de la clase</label>
            <textarea
              id="video-descripcion"
              {...register('descripcion')}
              rows={4}
              placeholder="Ej: En esta clase aprenderemos los fundamentos..."
              className={`${inputClass} flex-1 min-h-[96px] resize-none scrollbar-hide`}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_140px] gap-4">
            <div>
              <label htmlFor="video-categoria" className={labelClass}>Categoría *</label>
              <input type="hidden" {...register('idCategoria', { required: 'Obligatorio' })} />
              <SelectAdmin
                id="video-categoria"
                value={watch('idCategoria') ?? ''}
                onChange={(valor) => {
                  setValue('idCategoria', valor, { shouldValidate: true, shouldDirty: true });
                  setValue('idModulo', '', { shouldDirty: true });
                }}
                opciones={categorias.map((cat) => ({ valor: cat.id, texto: tituloVisible(cat.titulo) }))}
                placeholder="Elegí una categoría..."
                invalido={!!errors.idCategoria}
              />
              {errors.idCategoria && <span className="text-red-500 text-xs mt-1">{errors.idCategoria.message}</span>}
            </div>
            <div>
              <label htmlFor="video-mes" className={labelClass}>Módulo *</label>
              <input type="hidden" {...register('idModulo', { required: 'Elegí un módulo' })} />
              <SelectAdmin
                id="video-mes"
                value={watch('idModulo') ?? ''}
                onChange={(valor) => setValue('idModulo', valor, { shouldValidate: true, shouldDirty: true })}
                opciones={modulos.map((modulo) => ({ valor: modulo.id, texto: nombreModuloAdmin(modulo) }))}
                placeholder={watch('idCategoria') ? 'Elegí un módulo...' : 'Primero, la categoría'}
                disabled={modulos.length === 0}
                invalido={!!errors.idModulo}
              />
              {errors.idModulo && <span className="text-red-500 text-xs mt-1">{errors.idModulo.message}</span>}
            </div>
            <div>
              <label htmlFor="video-orden" className={labelClass}>N° de orden</label>
              <input id="video-orden" type="number" {...register('orden')} min="1" className={inputClass} />
            </div>
          </div>
        </div>

        {/* MINIATURA, ARCHIVO Y BOTONES */}
        <div className={`${tarjetaClass} flex flex-col gap-4 self-start`}>
          <h3 className="text-sm font-bold text-white">Miniatura y archivo</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <div className={recuadroArchivo}>
                <input type="file" accept="image/*" aria-label="Cambiar la miniatura" onChange={handleImageChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20" />
                {miniatura && (
                  <>
                    <img src={miniatura} alt="Vista previa de la miniatura" className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:opacity-40 transition-opacity" />
                    {archivoImagen && (
                      <button aria-label="Deshacer la miniatura elegida" title="Deshacer"
                        type="button"
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleEliminarMiniaturaNueva(); }}
                        className="absolute top-1.5 right-1.5 z-30 p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </>
                )}
                <div className="z-10 flex flex-col items-center pointer-events-none">
                  <ImageIcon className="h-6 w-6 mb-1 text-white" />
                  <span className="text-[11px] font-medium text-white drop-shadow-md">{miniatura ? 'Cambiar' : 'Subir'}</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-gray-300">Miniatura</span>
                <button type="button" onClick={() => setIsGaleriaOpen(true)} title="Elegir de la galería" className="flex items-center gap-1 text-[11px] font-bold text-[#d7f250] hover:text-white transition-colors cursor-pointer">
                  <Library size={12} /> Galería
                </button>
              </div>
              <span className="text-[11px] text-gray-500 -mt-1">Recomendado 16:9</span>
            </div>

            {/* Reemplazar el archivo: se sube en segundo plano y las alumnas ven el actual hasta que el nuevo esté listo. */}
            <div className="flex flex-col gap-1.5">
              {subidaEnCurso ? (
                <div className={`${recuadroArchivo} cursor-default border-[#d7f250]/40 hover:border-[#d7f250]/40`}>
                  <Loader2 className="h-6 w-6 mb-1 text-[#d7f250] animate-spin" />
                  <span className="text-[11px] font-medium text-[#d7f250] text-center px-2">Subida en curso</span>
                </div>
              ) : archivoVideo ? (
                <div className={`${recuadroArchivo} cursor-default border-solid border-[#d7f250]/40`}>
                  <button type="button" onClick={quitarArchivoVideo} aria-label="No reemplazar el archivo" title="No reemplazar" className="absolute top-1.5 right-1.5 z-30 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5">
                    <X size={14} />
                  </button>
                  <Film className="h-6 w-6 mb-1 text-[#d7f250]" aria-hidden="true" />
                  <span className="text-[11px] font-medium text-[#d7f250] truncate w-full text-center px-2" title={archivoVideo.name}>{archivoVideo.name}</span>
                  <span className="text-[10px] text-gray-500">{(archivoVideo.size / (1024 * 1024)).toFixed(1)} MB</span>
                </div>
              ) : (
                <label className={`${recuadroArchivo} focus-within:border-[#d7f250]`}>
                  <input type="file" accept="video/*" onChange={handleVideoChange} className="sr-only" />
                  <Film className="h-6 w-6 mb-1 text-white" aria-hidden="true" />
                  <span className="text-[11px] font-medium text-white text-center px-2">{estado === 'ERROR' ? 'Subir de nuevo' : 'Reemplazar'}</span>
                </label>
              )}
              <span className="text-xs font-bold text-gray-300">Archivo del video</span>
              <span className="text-[11px] text-gray-500 -mt-1">{archivoVideo ? 'Se sube al guardar' : 'Opcional'}</span>
            </div>
          </div>
          <p className="text-[11px] text-gray-500 leading-relaxed">
            Si reemplazás el archivo, las alumnas siguen viendo el actual mientras Mux procesa el nuevo, y su progreso se conserva.
          </p>

          <div className="border-t border-neutral-800 pt-4 flex items-center gap-2 [&>button]:flex-1 [&>button]:justify-center">
            <button
              type="button"
              onClick={() => navigate('/admin/videos')}
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-full bg-[#d7f250] hover:bg-[#c4dd46] px-5 py-2.5 text-xs font-black uppercase tracking-widest text-[#131313] transition-colors disabled:opacity-40 cursor-pointer"
            >
              {isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Guardando...</> : <><Save className="w-4 h-4" /> Guardar cambios</>}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
