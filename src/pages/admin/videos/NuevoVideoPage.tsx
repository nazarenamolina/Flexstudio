import { useState } from 'react';
import { ArrowLeft, Image as ImageIcon, Loader2, Library, Trash2, Film, UploadCloud } from 'lucide-react';
import { useNuevoVideo } from '../../../hooks/useNuevoVideoPage';
import { GaleriaModal } from '../../../components/GaleriaModal';
import { tituloVisible } from '../../../titulos';
import { nombreModuloAdmin } from '../../../modulos';
import { campoAdmin } from '../../../estilosAdmin';

import { SelectAdmin } from '../../../components/SelectAdmin';
const labelClass = "block text-sm font-bold text-gray-400 mb-2";
const tarjetaClass = "bg-[#1a1a1a] p-5 md:p-6 rounded-[24px] border border-neutral-800 shadow-sm";
const recuadroArchivo = "relative aspect-video w-full border-2 border-dashed border-gray-700 hover:border-[#d7f250] rounded-xl flex flex-col items-center justify-center transition-colors bg-[#0a0a0a] overflow-hidden group cursor-pointer";

export const NuevoVideoPage = () => {
  const {register, handleSubmit, errors, watch, setValue, categorias, cargandoCategorias, archivos, estadoSubida, handleFileChange, handleSelectFromGallery, handleEliminarMiniatura, quitarVideo, navigate} = useNuevoVideo();
  const modulos = categorias.find((cat) => cat.id === watch('idCategoria'))?.modulos ?? [];
  const [isGaleriaOpen, setIsGaleriaOpen] = useState(false);
  const inputClass = campoAdmin;
  const conectando = estadoSubida === 'PIDIENDO_URL';
  const getPreviewUrl = (archivo: File | string | null) => {
    if (!archivo) return null;
    return typeof archivo === 'string' ? archivo : URL.createObjectURL(archivo);
  };

  return (
    <div className="w-full h-full flex flex-col font-sans overflow-y-auto custom-scrollbar pr-2 pb-6">

      <GaleriaModal
        isOpen={isGaleriaOpen}
        onClose={() => setIsGaleriaOpen(false)}
        onSelectImagen={(url) => handleSelectFromGallery(url)}
      />

      <div className="flex items-center gap-4 mb-6 shrink-0">
        <button type="button" aria-label="Volver a videos" title="Volver a videos" onClick={() => navigate('/admin/videos')} className="p-2 bg-[#d7f250] rounded-full text-[#131313] transition-colors cursor-pointer">
          <ArrowLeft size={24} />
        </button>
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Nuevo Video</h1>
          <p className="text-gray-400 text-sm truncate">{watch('titulo')?.trim() || 'Subí una clase nueva a un módulo.'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-[1fr_440px] gap-5">

        {/* DATOS DE LA CLASE */}
        <div className={`${tarjetaClass} flex flex-col gap-4`}>
          <div>
            <label htmlFor="video-titulo" className={labelClass}>Título del video *</label>
            <input id="video-titulo" type="text" {...register('titulo', { required: 'El título es obligatorio' })} placeholder="Ej: Clase 1 - Introducción" className={inputClass} />
            {errors.titulo && <span className="text-red-500 text-xs mt-1">{errors.titulo.message}</span>}
          </div>

          <div className="flex flex-1 flex-col">
            <label htmlFor="video-descripcion" className={labelClass}>Descripción de la clase</label>
            <textarea
              id="video-descripcion"
              {...register('descripcion')}
              rows={4}
              placeholder="Ej: En esta clase aprenderemos los fundamentos técnicos de la coreografía..."
              className={`${inputClass} flex-1 min-h-[96px] resize-none scrollbar-hide`}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_140px] gap-4">
            <div>
              <label htmlFor="video-categoria" className={labelClass}>Categoría *</label>
              <input type="hidden" {...register('idCategoria', { required: 'Elegí una categoría' })} />
              <SelectAdmin
                id="video-categoria"
                value={watch('idCategoria') ?? ''}
                onChange={(valor) => {
                  setValue('idCategoria', valor, { shouldValidate: true, shouldDirty: true });
                  setValue('idModulo', '', { shouldDirty: true });
                }}
                opciones={categorias.map((cat) => ({ valor: cat.id, texto: tituloVisible(cat.titulo) }))}
                placeholder={cargandoCategorias ? 'Cargando...' : 'Elegí una categoría...'}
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
              <input id="video-orden" type="number" {...register('orden')} min="1" placeholder="Ej: 1" className={inputClass} />
            </div>
          </div>
        </div>

        {/* ARCHIVOS Y BOTONES */}
        <div className={`${tarjetaClass} flex flex-col gap-4 self-start`}>
          <h3 className="text-sm font-bold text-white">Video y miniatura</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <div className={recuadroArchivo}>
                <input type="file" accept="video/mp4,video/x-m4v,video/*" aria-label="Elegir el archivo de video" onChange={(e) => handleFileChange(e, 'video')} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20" />
                {archivos.video && (
                  <button aria-label="Quitar el video elegido" title="Quitar"
                    type="button"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); quitarVideo(); }}
                    className="absolute top-1.5 right-1.5 z-30 p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
                <Film className={`h-6 w-6 mb-1 ${archivos.video ? 'text-[#d7f250]' : 'text-gray-500'}`} />
                <span className={`text-[11px] font-medium text-center px-2 truncate w-full ${archivos.video ? 'text-[#d7f250]' : 'text-gray-500'}`}>
                  {archivos.video ? archivos.video.name : 'Elegir video'}
                </span>
              </div>
              <span className="text-xs font-bold text-gray-300">Video *</span>
              <span className="text-[11px] text-gray-500 -mt-1">MP4 u otro formato de video</span>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className={recuadroArchivo}>
                <input type="file" accept="image/*" aria-label="Elegir la miniatura" onChange={(e) => handleFileChange(e, 'imagen')} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20" />
                {archivos.imagen && (
                  <>
                    <img src={getPreviewUrl(archivos.imagen)!} alt="Vista previa de la miniatura" className="absolute inset-0 w-full h-full object-cover opacity-70" />
                    <button aria-label="Quitar la miniatura" title="Quitar"
                      type="button"
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleEliminarMiniatura(); }}
                      className="absolute top-1.5 right-1.5 z-30 p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
                <div className="z-10 flex flex-col items-center pointer-events-none">
                  <ImageIcon className={`h-6 w-6 mb-1 ${archivos.imagen ? 'text-white' : 'text-gray-500'}`} />
                  <span className={`text-[11px] font-medium ${archivos.imagen ? 'text-white drop-shadow-md' : 'text-gray-500'}`}>{archivos.imagen ? 'Cambiar' : 'Subir'}</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-gray-300">Miniatura</span>
                <button type="button" onClick={() => setIsGaleriaOpen(true)} title="Elegir de la galería" className="flex items-center gap-1 text-[11px] font-bold text-[#d7f250] hover:text-white transition-colors cursor-pointer">
                  <Library size={12} /> Galería
                </button>
              </div>
              <span className="text-[11px] text-gray-500 -mt-1">Opcional · 16:9</span>
            </div>
          </div>

          <div className="mt-2 border-t border-neutral-800 pt-4 flex flex-col gap-3">
            <p className="text-xs text-gray-400">El video se sube en segundo plano: podés seguir usando el panel mientras tanto.</p>
            <div className="flex items-center gap-2 [&>button]:flex-1 [&>button]:justify-center">
              <button
                type="button"
                onClick={() => navigate('/admin/videos')}
                disabled={conectando}
                className="flex items-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 disabled:opacity-40 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={conectando}
                className="flex items-center gap-2 rounded-full bg-[#d7f250] hover:bg-[#c4dd46] px-5 py-2.5 text-xs font-black uppercase tracking-widest text-[#131313] transition-colors disabled:opacity-40 cursor-pointer"
              >
                {conectando ? <><Loader2 className="w-4 h-4 animate-spin" /> Conectando...</> : <><UploadCloud className="w-4 h-4" /> Subir video</>}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
