import { useState } from 'react';
import { ArrowLeft, Save, Loader2, Plus, Trash2, FileText, Sparkles, CalendarDays } from 'lucide-react';
import { useNuevaCategoria } from '../../../hooks/useNuevaCategoria';
import { Controller } from 'react-hook-form';
import { IconPicker } from '../../../components/IconPicker';
import { ToggleDestacada } from '../../../components/ToggleDestacada';
import { GaleriaModal } from '../../../components/GaleriaModal';
import { CamposPrecio } from '../../../components/CamposPrecio';
import { CamposTitulo } from '../../../components/CamposTitulo';
import { MultimediaCategoria } from '../../../components/MultimediaCategoria';
import { tituloVisible } from '../../../titulos';
import { campoAdmin } from '../../../estilosAdmin';

// Misma organización que la edición: pestañas y el botón siempre a la vista.
type Pestana = 'informacion' | 'beneficios' | 'mes';
const ID_FORMULARIO = 'form-nueva-categoria';

const labelClass = "block text-sm font-bold text-gray-400 mb-2";
const inputClass = campoAdmin;
const tarjetaClass = "bg-[#1a1a1a] p-5 md:p-6 rounded-[24px] border border-neutral-800 shadow-sm";

export const NuevaCategoriaPage = () => {
  const {
    register, handleSubmit, errors, isSubmitting, estadoSubida,
     archivos, handleFileChange, handleSelectFromGallery,
    handleEliminarMultimedia, watch, navigate, beneficiosFields,
    appendBeneficio, removeBeneficio, control
  } = useNuevaCategoria();

  const [pestana, setPestana] = useState<Pestana>('informacion');
  const [modalGaleriaDestino, setModalGaleriaDestino] = useState<'imagenTarjeta' | 'imagenHero' | null>(null);

  const titulo = watch('titulo') || '';
  const descCard = watch('descripcionCard') || '';
  const descBreve = watch('descripcionBreve') || '';
  const creando = isSubmitting || estadoSubida !== 'IDLE';
  const errorEnInformacion = !!errors.titulo;
  const errorEnMes = !!(errors.precioArs || errors.precioUsd);

  // Si al crear aparece un error en otra pestaña, se lleva ahí para mostrarlo.
  const [erroresVistos, setErroresVistos] = useState({ informacion: false, mes: false });
  if (errorEnInformacion !== erroresVistos.informacion || errorEnMes !== erroresVistos.mes) {
    setErroresVistos({ informacion: errorEnInformacion, mes: errorEnMes });
    if (errorEnInformacion && !erroresVistos.informacion) setPestana('informacion');
    else if (errorEnMes && !erroresVistos.mes) setPestana('mes');
  }

  const getPreviewUrl = (archivo: File | string | null) => {
    if (!archivo) return null;
    return typeof archivo === 'string' ? archivo : URL.createObjectURL(archivo);
  };

  // "Crear categoría" con un recordatorio de qué se crea. En "columna" ocupa todo el ancho
  // (columna derecha de Información); en "pie", va al final de la card de cada pestaña.
  const barraCrear = (forma: 'columna' | 'pie') => (
    <div className={`flex gap-3 ${
      forma === 'pie' ? 'flex-col sm:flex-row sm:items-center justify-between' : 'flex-col'
    }`}>
      <p className="text-xs text-gray-400">La categoría se crea con su Módulo 1. Los demás módulos se agregan después, al editarla.</p>
      <div className={`flex items-center gap-2 ${forma === 'columna' ? '[&>button]:flex-1 [&>button]:justify-center' : ''}`}>
        <button
          type="button"
          onClick={() => navigate('/admin/categorias')}
          disabled={creando}
          className="flex items-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 disabled:opacity-40 cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          form={ID_FORMULARIO}
          disabled={creando}
          className="flex items-center gap-2 rounded-full bg-[#d7f250] hover:bg-[#c4dd46] px-5 py-2.5 text-xs font-black uppercase tracking-widest text-[#131313] transition-colors disabled:opacity-40 cursor-pointer"
        >
          {creando ? <><Loader2 className="w-4 h-4 animate-spin" /> Creando...</> : <><Save className="w-4 h-4" /> Crear categoría</>}
        </button>
      </div>
    </div>
  );

  const pieDeCard = (
    <div className="-mx-5 -mb-5 md:-mx-6 md:-mb-6 rounded-b-[24px] border-t border-neutral-800 bg-[#1a1a1a] px-5 py-4 md:px-6 sticky bottom-0 z-20">
      {barraCrear('pie')}
    </div>
  );

  const pestanas: { id: Pestana; texto: string; icono: typeof FileText; error: boolean }[] = [
    { id: 'informacion', texto: 'Información', icono: FileText, error: errorEnInformacion },
    { id: 'beneficios', texto: `Beneficios (${beneficiosFields.length})`, icono: Sparkles, error: false },
    { id: 'mes', texto: 'Módulo 1 y precio', icono: CalendarDays, error: errorEnMes },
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

      {/* HEADER */}
      <div className="flex items-center gap-4 mb-4 shrink-0">
        <button aria-label="Volver a categorías" title="Volver a categorías" onClick={() => navigate('/admin/categorias')} type="button" disabled={isSubmitting} className="p-2 bg-[#d7f250] rounded-full text-[#131313] transition-colors disabled:opacity-50 cursor-pointer">
          <ArrowLeft size={24} />
        </button>
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Nueva Categoría</h1>
          <p className="text-gray-400 text-sm truncate">{tituloVisible(titulo) || 'Completá los datos y creala con su Módulo 1.'}</p>
        </div>
      </div>

      {/* PESTAÑAS */}
      <div role="tablist" aria-label="Secciones de la categoría" className="flex gap-1 overflow-x-auto scrollbar-hide border-b border-neutral-800 mb-5 shrink-0">
        {pestanas.map(({ id, texto, icono: Icono, error }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={pestana === id}
            onClick={() => setPestana(id)}
            className={`flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-bold border-b-2 -mb-px transition-colors cursor-pointer ${
              pestana === id ? 'border-[#d7f250] text-[#d7f250]' : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Icono size={16} aria-hidden="true" /> {texto}
            {error && <span className="h-2 w-2 rounded-full bg-red-500" aria-label="Tiene un error" />}
          </button>
        ))}
      </div>

      {/* Un solo formulario: las pestañas solo ocultan partes, así no se pierde nada al cambiar. */}
      <form id={ID_FORMULARIO} onSubmit={handleSubmit} className="flex flex-col pb-6">

        {/* INFORMACIÓN */}
        <div role="tabpanel" className={pestana === 'informacion' ? 'grid grid-cols-1 xl:grid-cols-[1fr_440px] gap-5' : 'hidden'}>
          <div className={`${tarjetaClass} flex flex-col gap-4`}>
            <Controller
              control={control}
              name="titulo"
              rules={{ validate: (v) => tituloVisible(v ?? '') !== '' || 'Escribí al menos la parte destacada' }}
              render={({ field }) => (
                <CamposTitulo value={field.value ?? ''} onChange={field.onChange} error={errors.titulo?.message} labelClass={labelClass} inputClass={inputClass} idBase="nueva-titulo" />
              )}
            />

            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="nueva-card" className={labelClass}>Descripción de la tarjeta de inicio</label>
                <span className={`text-xs font-bold ${descCard.length >= 255 ? 'text-red-500' : 'text-gray-500'}`}>{descCard.length} / 255</span>
              </div>
              <textarea id="nueva-card" rows={2} maxLength={255} {...register('descripcionCard')} placeholder="Breve descripción para la tarjeta..." className={`${inputClass} resize-none scrollbar-hide`} />
            </div>

            <div className="flex flex-1 flex-col">
              <label htmlFor="nueva-detallada" className={labelClass}>Descripción detallada de la categoría</label>
              <textarea id="nueva-detallada" rows={4} {...register('descripcionDetallada')} placeholder="Con este entrenamiento especializado vas a potenciar tu flexibilidad de forma progresiva y segura..." className={`${inputClass} flex-1 min-h-[96px] resize-none scrollbar-hide`} />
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
              vistaTarjeta={getPreviewUrl(archivos.imagenTarjeta)}
              vistaHero={getPreviewUrl(archivos.imagenHero)}
              videoNuevo={archivos.videoMuestra?.name ?? null}
              tieneVideo={false}
              onArchivo={handleFileChange}
              onGaleria={setModalGaleriaDestino}
              onQuitar={handleEliminarMultimedia}
              pie={barraCrear('columna')}
            />
          </div>
        </div>

        {/* BENEFICIOS */}
        <div role="tabpanel" className={pestana === 'beneficios' ? `${tarjetaClass} flex flex-col gap-5` : 'hidden'}>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="nueva-breve" className={labelClass}>Descripción de suscripción</label>
              <span className={`text-xs font-bold ${descBreve.length >= 255 ? 'text-red-500' : 'text-gray-500'}`}>{descBreve.length} / 255</span>
            </div>
            <textarea id="nueva-breve" rows={2} maxLength={255} {...register('descripcionBreve')} placeholder="Ej: Únete a esta suscripción y obtén acceso a..." className={`${inputClass} resize-none scrollbar-hide`} />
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
                      onClick={() => removeBeneficio(index)}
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

          {pieDeCard}
        </div>

        {/* MES 1 Y PRECIO */}
        <div role="tabpanel" className={pestana === 'mes' ? `${tarjetaClass} flex flex-col gap-5` : 'hidden'}>
          <div>
            <h3 className="text-lg font-bold text-white">Módulo 1</h3>
            <p className="text-sm text-gray-400 mt-1">La categoría se crea con su primer módulo y este es su precio. Los demás módulos, con sus precios, se agregan después desde la edición.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label htmlFor="primer-mes-titulo" className={labelClass}>Título del Módulo 1 (opcional)</label>
              <input id="primer-mes-titulo" type="text" maxLength={150} {...register('tituloPrimerModulo')} placeholder="Ej: Fundamentos" className={inputClass} />
            </div>
            <CamposPrecio register={register} control={control} errors={errors} labelClass={labelClass} inputClass={inputClass} />
          </div>

          {pieDeCard}
        </div>
      </form>
    </div>
  );
};
