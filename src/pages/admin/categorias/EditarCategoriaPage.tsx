import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, Plus, Trash2, Undo2, FileText, Sparkles, CalendarDays } from 'lucide-react';
import { useEditarCategoria } from '../../../hooks/useEditarCategoria';
import { Controller } from 'react-hook-form';
import { IconPicker } from '../../../components/IconPicker';
import { ConfirmarEliminarModal } from '../../../components/ConfirmarEliminarModal';
import { ToggleDestacada } from '../../../components/ToggleDestacada';
import { GaleriaModal } from '../../../components/GaleriaModal';
import { ModulosAdmin } from '../../../components/ModulosAdmin';
import { CamposTitulo } from '../../../components/CamposTitulo';
import { MultimediaCategoria } from '../../../components/MultimediaCategoria';
import { tituloVisible } from '../../../titulos';

import { campoAdmin } from '../../../estilosAdmin';
type Pestana = 'informacion' | 'beneficios' | 'meses';
const PESTANAS: Pestana[] = ['informacion', 'beneficios', 'meses'];
const ID_FORMULARIO = 'form-editar-categoria';

const labelClass = "block text-sm font-bold text-gray-400 mb-2";
const inputClass = campoAdmin;
const tarjetaClass = "bg-[#1a1a1a] p-5 md:p-6 rounded-[24px] border border-neutral-800 shadow-sm";

export const EditarCategoriaPage = () => {
  const {
    register, handleSubmit, errors, isSubmitting, cargandoDatos, estadoSubida,
     archivos, imagenesActuales, handleFileChange, handleSelectFromGallery,
    handleEliminarMultimedia, watch, navigate, beneficiosFields, appendBeneficio,
    removeBeneficio, control, idCategoria, modulos, hayCambios, descartarCambios,
  } = useEditarCategoria();

  // La pestaña va en la URL (?pestana=meses) para que recargar o volver deje en el mismo lugar.
  const [params, setParams] = useSearchParams();
  const pestanaUrl = params.get('pestana') as Pestana | null;
  const pestana: Pestana = pestanaUrl && PESTANAS.includes(pestanaUrl) ? pestanaUrl : 'informacion';
  const irA = (nueva: Pestana) => setParams((p) => { p.set('pestana', nueva); return p; }, { replace: true });

  const [itemAEliminar, setItemAEliminar] = useState<{
    tipo: 'hero' | 'tarjeta' | 'video' | 'beneficio' | null;
    indexBeneficio?: number;
    tituloMostrar: string;
  } | null>(null);

  const [modalGaleriaDestino, setModalGaleriaDestino] = useState<'imagenTarjeta' | 'imagenHero' | null>(null);

  // El único campo obligatorio está en "Información": si falla al guardar desde otra pestaña, se muestra.
  useEffect(() => {
    if (errors.titulo && pestana !== 'informacion') irA('informacion');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errors.titulo]);

  const getPreviewUrl = (archivoNuevo: File | string | null, imagenActual: string) => {
    if (archivoNuevo) {
      return typeof archivoNuevo === 'string' ? archivoNuevo : URL.createObjectURL(archivoNuevo);
    }
    return imagenActual;
  };

  if (cargandoDatos) {
    return <div className="w-full h-full flex items-center justify-center text-[#d7f250]"><Loader2 className="w-10 h-10 animate-spin" /></div>;
  }

  const titulo = watch('titulo') || '';
  const descCard = watch('descripcionCard') || '';
  const descBreve = watch('descripcionBreve') || '';
  const guardando = isSubmitting || estadoSubida !== 'IDLE';

  const confirmarEliminacion = () => {
    if (!itemAEliminar || !itemAEliminar.tipo) {
      setItemAEliminar(null);
      return;
    }

    if (itemAEliminar.tipo === 'beneficio') {
      if (itemAEliminar.indexBeneficio !== undefined) {
        removeBeneficio(itemAEliminar.indexBeneficio);
      }
    } else {
      handleEliminarMultimedia(itemAEliminar.tipo);
    }

    setItemAEliminar(null);
  };

  // "Sin cambios" o "Tenés cambios sin guardar", con Descartar y Guardar. En "columna" los botones
  // ocupan todo el ancho (columna derecha de Información); en "fila", todo en una línea.
  const barraGuardar = (forma: 'columna' | 'pie') => (
    <div className={`flex gap-3 transition-colors ${
      forma === 'pie'
        ? 'flex-col sm:flex-row sm:items-center justify-between'
        : 'flex-col'
    }`}>
      <p className="text-sm font-bold" aria-live="polite">
        {hayCambios
          ? <span className="text-[#d7f250]">Tenés cambios sin guardar</span>
          : <span className="text-gray-500">Sin cambios</span>}
      </p>
      <div className={`flex items-center gap-2 ${forma === 'columna' ? '[&>button]:flex-1 [&>button]:justify-center' : ''}`}>
        <button
          type="button"
          onClick={descartarCambios}
          disabled={!hayCambios || guardando}
          className="flex items-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
        >
          <Undo2 size={14} /> Descartar
        </button>
        <button
          type="submit"
          form={ID_FORMULARIO}
          disabled={!hayCambios || guardando}
          className="flex items-center gap-2 rounded-full bg-[#d7f250] hover:bg-[#c4dd46] px-5 py-2.5 text-xs font-black uppercase tracking-widest text-[#131313] transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          {guardando ? <><Loader2 className="w-4 h-4 animate-spin" /> Guardando...</> : <><Save className="w-4 h-4" /> Guardar cambios</>}
        </button>
      </div>
    </div>
  );

  const pestanas: { id: Pestana; texto: string; icono: typeof FileText }[] = [
    { id: 'informacion', texto: 'Información', icono: FileText },
    { id: 'beneficios', texto: `Beneficios (${beneficiosFields.length})`, icono: Sparkles },
    { id: 'meses', texto: `Módulos (${modulos.length})`, icono: CalendarDays },
  ];

  return (
    <div className="w-full h-full flex flex-col font-sans overflow-y-auto custom-scrollbar pr-2">

      <GaleriaModal
        isOpen={modalGaleriaDestino !== null}
        onClose={() => setModalGaleriaDestino(null)}
        onSelectImagen={(url) => {
          if (modalGaleriaDestino) {
            handleSelectFromGallery(url, modalGaleriaDestino);
          }
        }}
      />

      <ConfirmarEliminarModal
        isOpen={!!itemAEliminar}
        onClose={() => setItemAEliminar(null)}
        onConfirm={confirmarEliminacion}
        tituloItem={itemAEliminar?.tituloMostrar || ''}
        estaEliminando={false}
        titulo="Quitar"
        textoConfirmar="Sí, quitar"
        mensaje={
          <>
            Se quita <strong className="text-white">"{itemAEliminar?.tituloMostrar}"</strong> de esta clase. El cambio se aplica
            recién cuando tocás "Guardar"; si salís sin guardar, queda como estaba.
          </>
        }
      />

      <div className="flex items-center gap-4 mb-4 shrink-0">
        <button aria-label="Volver a categorías" title="Volver a categorías" onClick={() => navigate('/admin/categorias')} type="button" disabled={isSubmitting} className="p-2 bg-[#d7f250] rounded-full text-[#131313] transition-colors disabled:opacity-50 cursor-pointer"><ArrowLeft size={24} /></button>
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Editar Categoría</h1>
          <p className="text-gray-400 text-sm truncate">{tituloVisible(titulo) || 'Sin título'}</p>
        </div>
      </div>

      {/* PESTAÑAS */}
      <div role="tablist" aria-label="Secciones de la categoría" className="flex gap-1 overflow-x-auto scrollbar-hide border-b border-neutral-800 mb-5 shrink-0">
        {pestanas.map(({ id, texto, icono: Icono }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={pestana === id}
            onClick={() => irA(id)}
            className={`flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-bold border-b-2 -mb-px transition-colors cursor-pointer ${
              pestana === id ? 'border-[#d7f250] text-[#d7f250]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Icono size={16} aria-hidden="true" /> {texto}
            {id === 'informacion' && errors.titulo && <span className="h-2 w-2 rounded-full bg-red-500" aria-label="Tiene un error" />}
          </button>
        ))}
      </div>

      {/* MESES: se guardan al instante, fuera del formulario. */}
      {pestana === 'meses' && idCategoria && (
        <div className="pb-10">
          <ModulosAdmin idCategoria={idCategoria} modulos={modulos} />
        </div>
      )}

      {/* El formulario queda montado en todas las pestañas (solo se oculta): así no se pierden cambios al cambiar de pestaña. */}
      <form id={ID_FORMULARIO} onSubmit={handleSubmit} className={pestana === 'meses' ? 'hidden' : 'flex flex-col pb-6'}>

        {/* INFORMACIÓN: textos a la izquierda; configuración, imágenes y video a la derecha. Pensado para entrar en una pantalla. */}
        <div role="tabpanel" className={pestana === 'informacion' ? 'grid grid-cols-1 xl:grid-cols-[1fr_440px] gap-5' : 'hidden'}>
          <div className={`${tarjetaClass} flex flex-col gap-4`}>
            <Controller
              control={control}
              name="titulo"
              rules={{ validate: (v) => tituloVisible(v ?? '') !== '' || 'Escribí al menos la parte destacada' }}
              render={({ field }) => (
                <CamposTitulo value={field.value ?? ''} onChange={field.onChange} error={errors.titulo?.message} labelClass={labelClass} inputClass={inputClass} idBase="categoria-titulo" />
              )}
            />

            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="categoria-card" className={labelClass}>Descripción de la tarjeta de inicio</label>
                <span className={`text-xs font-bold ${descCard.length >= 255 ? 'text-red-500' : 'text-gray-500'}`}>{descCard.length} / 255</span>
              </div>
              <textarea id="categoria-card" rows={2} maxLength={255} {...register('descripcionCard')} placeholder="Breve descripción para la tarjeta..." className={`${inputClass} resize-none scrollbar-hide`} />
            </div>

            <div className="flex flex-1 flex-col">
              <label htmlFor="categoria-detallada" className={labelClass}>Descripción detallada de la categoría</label>
              <textarea id="categoria-detallada" rows={4} {...register('descripcionDetallada')} placeholder="Texto largo que acompaña al video hero..." className={`${inputClass} flex-1 min-h-[96px] resize-none scrollbar-hide`} />
            </div>
          </div>

          <div className="flex flex-col gap-5">
            <div className={`${tarjetaClass} flex items-center justify-between gap-4`}>
              <div>
                <p className="text-sm font-bold text-white mb-1">Clase destacada</p>
                <p className="text-xs text-gray-400">Se muestra al principio en la página principal.</p>
              </div>
              <Controller
                control={control}
                name="destacada"
                render={({ field }) => (
                  <ToggleDestacada habilitado={field.value} onChange={field.onChange} deshabilitado={isSubmitting} />
                )}
              />
            </div>

            <MultimediaCategoria
              className={tarjetaClass}
              vistaTarjeta={getPreviewUrl(archivos.imagenTarjeta, imagenesActuales.imagenTarjeta) || null}
              vistaHero={getPreviewUrl(archivos.imagenHero, imagenesActuales.imagenHero) || null}
              videoNuevo={archivos.videoMuestra?.name ?? null}
              tieneVideo={imagenesActuales.tieneVideo}
              onArchivo={handleFileChange}
              onGaleria={setModalGaleriaDestino}
              onQuitar={(tipo) => setItemAEliminar({
                tipo,
                tituloMostrar: tipo === 'video' ? 'el video de muestra' : tipo === 'hero' ? 'la imagen principal' : 'la imagen de la tarjeta',
              })}
              pie={barraGuardar('columna')}
            />
          </div>
        </div>

        {/* BENEFICIOS: tarjetas compactas (ícono, título y descripción) de a tres por fila. */}
        <div role="tabpanel" className={pestana === 'beneficios' ? `${tarjetaClass} flex flex-col gap-5` : 'hidden'}>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="categoria-breve" className={labelClass}>Descripción de suscripción</label>
              <span className={`text-xs font-bold ${descBreve.length >= 255 ? 'text-red-500' : 'text-gray-500'}`}>{descBreve.length} / 255</span>
            </div>
            <textarea id="categoria-breve" rows={2} maxLength={255} {...register('descripcionBreve')} placeholder="Ej: Únete a esta suscripción y obtén acceso a..." className={`${inputClass} resize-none scrollbar-hide`} />
          </div>

          <div>
            <p className={labelClass}>Lista de beneficios</p>
            <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
              {beneficiosFields.map((field, index) => (
                <div key={field.id} className="flex flex-col gap-3 rounded-xl border border-white/5 bg-[#131313] p-4 transition-all hover:border-white/15 focus-within:border-[#d7f250]/50 focus-within:shadow-[0_0_20px_rgba(215,242,80,0.08)]">
                  <div className="flex items-center gap-2">
                    <Controller
                      control={control}
                      name={`beneficios.${index}.icono`}
                      defaultValue="CheckCircle"
                      render={({ field }) => (
                        <IconPicker value={field.value || 'CheckCircle'} onChange={field.onChange} />
                      )}
                    />
                    <input type="text" aria-label={`Título del beneficio ${index + 1}`} {...register(`beneficios.${index}.titulo`)} placeholder={`Beneficio ${index + 1}`} className={`${inputClass} min-w-0 flex-1`} />
                    <button aria-label={`Eliminar el beneficio ${index + 1}`}
                      type="button"
                      onClick={() => setItemAEliminar({ tipo: 'beneficio', indexBeneficio: index, tituloMostrar: 'este beneficio' })}
                      className="h-[50px] w-11 shrink-0 flex items-center justify-center text-gray-500 hover:text-white hover:bg-red-500/20 rounded-xl transition-all border border-neutral-800 hover:border-red-500/50 bg-[#131313] cursor-pointer"
                      title="Eliminar beneficio"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <textarea rows={2} aria-label={`Descripción del beneficio ${index + 1}`} {...register(`beneficios.${index}.descripcion`)} placeholder="Descripción del beneficio..." className={`${inputClass} resize-none scrollbar-hide text-sm`} />
                </div>
              ))}

              <button
                type="button"
                onClick={() => appendBeneficio({ titulo: '', descripcion: '', icono: 'CheckCircle' })}
                className="min-h-[150px] rounded-xl border-2 border-dashed border-gray-700 hover:border-[#d7f250] text-gray-400 hover:text-[#d7f250] font-bold flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus size={22} /> Agregar un beneficio
              </button>
            </div>
          </div>

          {/* Pie de la card: con muchos beneficios queda pegado abajo de la pantalla mientras la card se ve. */}
          <div className={`sticky bottom-0 z-20 -mx-5 -mb-5 md:-mx-6 md:-mb-6 rounded-b-[24px] border-t bg-[#1a1a1a] px-5 py-4 md:px-6 transition-colors ${hayCambios ? 'border-[#d7f250]/40' : 'border-neutral-800'}`}>
            {barraGuardar('pie')}
          </div>
        </div>

      </form>
    </div>
  );
};
