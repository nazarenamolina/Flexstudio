import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, ExternalLink, Images, Loader2, Trash2, Upload, UserRound } from 'lucide-react';
import {
  obtenerSobreMiRequest, agregarFotoBiografiaRequest, ordenarFotosBiografiaRequest, eliminarFotoBiografiaRequest,
  crearMomentoRequest, actualizarMomentoRequest, ordenarMomentosRequest, eliminarMomentoRequest,
  FOTO_BIOGRAFIA_POR_DEFECTO, MAXIMO_FOTOS_BIOGRAFIA, MAXIMO_MOMENTOS, SECCIONES_SUGERIDAS, SECCION_VALIDA, normalizarSeccion,
  type FotoBiografia, type FotoMomento, type SobreMi,
} from '../../../api/sobreMi';
import { GaleriaModal } from '../../../components/GaleriaModal';
import { ConfirmarEliminarModal } from '../../../components/ConfirmarEliminarModal';
import { recortarCloudinary } from '../../../imagenes';
import { prepararImagen } from '../../../prepararImagen';
import { campoAdmin } from '../../../estilosAdmin';
import { TextosSobreMiAdmin } from './TextosSobreMiAdmin';

const claseBotonBorde = 'flex items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer';
const claseBotonLima = 'relative flex items-center justify-center gap-2 rounded-full bg-[#d7f250] px-4 py-3 text-xs font-black uppercase tracking-widest text-[#131313] transition-colors hover:bg-[#c4dd46] focus-within:ring-4 focus-within:ring-[#d7f250]/30';
const claseBotonChico = 'p-1.5 rounded-lg bg-black/60 text-white/80 backdrop-blur transition-colors cursor-pointer disabled:opacity-20 disabled:pointer-events-none';

type Destino = 'foto' | 'momento';

/** Admin de la página Sobre mí: la foto de la biografía y la galería "Momentos" con sus secciones (#). */
export const SobreMiAdminPage = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['sobre-mi'], queryFn: obtenerSobreMiRequest });
  const momentos = data?.momentos ?? [];
  const [pestana, setPestana] = useState<'fotos' | 'textos'>('fotos');
  const [galeriaPara, setGaleriaPara] = useState<Destino | null>(null);
  const [seccionNueva, setSeccionNueva] = useState('clases');
  const [subiendo, setSubiendo] = useState(0);
  const [subiendoBio, setSubiendoBio] = useState(0);
  // Qué se está por borrar: una foto de Momentos o una del carrusel de la biografía.
  const [aEliminar, setAEliminar] = useState<{ tipo: 'momento' | 'bio'; id: string; numero: number } | null>(null);
  const fotosBio = data?.fotosBiografia ?? [];
  const bioLleno = fotosBio.length >= MAXIMO_FOTOS_BIOGRAFIA;

  const refrescar = () => queryClient.invalidateQueries({ queryKey: ['sobre-mi'] });
  const secciones = [...new Set([...momentos.map((m) => m.seccion), ...SECCIONES_SUGERIDAS])];
  const seccionLista = normalizarSeccion(seccionNueva);
  const seccionOk = SECCION_VALIDA.test(seccionLista);
  const lleno = momentos.length >= MAXIMO_MOMENTOS;

  // --- Carrusel de la biografía ---
  const agregarBio = async (imagenes: (File | string)[]) => {
    const lugar = MAXIMO_FOTOS_BIOGRAFIA - fotosBio.length;
    if (imagenes.length > lugar) toast.error(`Entran ${lugar} fotos más en el carrusel: se agregan las primeras.`);
    const aSubir = imagenes.slice(0, Math.max(lugar, 0));
    setSubiendoBio(aSubir.length);
    let agregadas = 0;
    try {
      for (const imagen of aSubir) {
        const datos = new FormData();
        if (imagen instanceof File) datos.append('imagen', await prepararImagen(imagen));
        else datos.append('imagenUrl', imagen);
        await agregarFotoBiografiaRequest(datos);
        agregadas++;
        setSubiendoBio((n) => n - 1);
      }
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'No se pudo agregar la foto');
    } finally {
      setSubiendoBio(0);
      if (agregadas) toast.success(agregadas === 1 ? 'Foto agregada al carrusel' : `${agregadas} fotos agregadas al carrusel`);
      refrescar();
    }
  };

  /** Mueve una foto en una lista y guarda el orden nuevo (se ve al instante y se deshace si falla). */
  const reordenar = (lista: 'fotosBiografia' | 'momentos', ids: string[]) => ({
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['sobre-mi'] });
      const anterior = queryClient.getQueryData<SobreMi>(['sobre-mi']);
      queryClient.setQueryData<SobreMi>(['sobre-mi'], (d) => d && ({
        ...d, [lista]: ids.map((id, orden) => ({ ...(d[lista] as (FotoBiografia | FotoMomento)[]).find((f) => f.id === id)!, orden })),
      }));
      return anterior;
    },
  });

  const ordenarBioMutation = useMutation({
    mutationFn: ordenarFotosBiografiaRequest,
    onMutate: (ids: string[]) => reordenar('fotosBiografia', ids).onMutate(),
    onError: (error, _ids, anterior) => {
      queryClient.setQueryData(['sobre-mi'], anterior);
      toast.error(typeof error === 'string' ? error : 'No se pudo reordenar');
    },
    onSettled: refrescar,
  });

  const moverBio = (indice: number, direccion: -1 | 1) => {
    const ids = fotosBio.map((f) => f.id);
    const destino = indice + direccion;
    if (destino < 0 || destino >= ids.length) return;
    [ids[indice], ids[destino]] = [ids[destino], ids[indice]];
    ordenarBioMutation.mutate(ids);
  };


  /** Sube de a una para respetar el límite y el orden en que se eligieron. */
  const agregar = async (imagenes: (File | string)[]) => {
    if (!seccionOk) return toast.error('Escribí una sección válida antes de subir (por ejemplo, #competencias).');
    const lugar = MAXIMO_MOMENTOS - momentos.length;
    if (imagenes.length > lugar) toast.error(`Entran ${lugar} fotos más: se agregan las primeras.`);
    const aSubir = imagenes.slice(0, Math.max(lugar, 0));
    setSubiendo(aSubir.length);
    let agregadas = 0;
    try {
      for (const imagen of aSubir) {
        const datos = new FormData();
        if (imagen instanceof File) datos.append('imagen', await prepararImagen(imagen));
        else datos.append('imagenUrl', imagen);
        datos.append('seccion', seccionLista);
        await crearMomentoRequest(datos);
        agregadas++;
        setSubiendo((n) => n - 1);
      }
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'No se pudo agregar la foto');
    } finally {
      setSubiendo(0);
      if (agregadas) toast.success(agregadas === 1 ? `Foto agregada a #${seccionLista}` : `${agregadas} fotos agregadas a #${seccionLista}`);
      refrescar();
    }
  };

  const actualizarMutation = useMutation({
    mutationFn: ({ id, datos }: { id: string; datos: { seccion?: string; texto?: string } }) => actualizarMomentoRequest(id, datos),
    onSuccess: () => { toast.success('Foto guardada'); refrescar(); },
    onError: (error) => { toast.error(typeof error === 'string' ? error : 'No se pudo guardar la foto'); refrescar(); },
  });

  const ordenarMutation = useMutation({
    mutationFn: ordenarMomentosRequest,
    onMutate: (ids: string[]) => reordenar('momentos', ids).onMutate(),
    onError: (error, _ids, anterior) => {
      queryClient.setQueryData(['sobre-mi'], anterior);
      toast.error(typeof error === 'string' ? error : 'No se pudo reordenar');
    },
    onSettled: refrescar,
  });

  const eliminarMutation = useMutation({
    mutationFn: ({ tipo, id }: { tipo: 'momento' | 'bio'; id: string }) => (tipo === 'bio' ? eliminarFotoBiografiaRequest(id) : eliminarMomentoRequest(id)),
    onSuccess: () => { toast.success('Foto eliminada'); setAEliminar(null); refrescar(); },
    onError: (error) => toast.error(typeof error === 'string' ? error : 'No se pudo eliminar la foto'),
  });

  const mover = (indice: number, direccion: -1 | 1) => {
    const ids = momentos.map((m) => m.id);
    const destino = indice + direccion;
    if (destino < 0 || destino >= ids.length) return;
    [ids[indice], ids[destino]] = [ids[destino], ids[indice]];
    ordenarMutation.mutate(ids);
  };

  /** Guarda el texto o la sección al salir del campo, solo si cambió. */
  const guardarCampo = (foto: FotoMomento, campo: 'texto' | 'seccion', valor: string) => {
    if (campo === 'seccion') {
      const seccion = normalizarSeccion(valor);
      if (seccion === foto.seccion) return;
      if (!SECCION_VALIDA.test(seccion)) { toast.error('La sección tiene que tener entre 2 y 40 letras o números.'); refrescar(); return; }
      actualizarMutation.mutate({ id: foto.id, datos: { seccion } });
    } else {
      if (valor.trim() === (foto.texto ?? '')) return;
      actualizarMutation.mutate({ id: foto.id, datos: { texto: valor } });
    }
  };

  if (isLoading) {
    return <div className="min-h-[60vh] grid place-items-center"><Loader2 className="w-10 h-10 animate-spin text-[#d7f250]" /></div>;
  }

  return (
    <div className="max-w-7xl mx-auto pb-8">
      <GaleriaModal
        isOpen={galeriaPara !== null}
        onClose={() => setGaleriaPara(null)}
        onSelectImagen={(url) => {
          const destino = galeriaPara;
          setGaleriaPara(null);
          if (destino === 'foto') void agregarBio([url]);
          if (destino === 'momento') void agregar([url]);
        }}
      />
      <ConfirmarEliminarModal
        isOpen={aEliminar !== null}
        onClose={() => setAEliminar(null)}
        onConfirm={() => aEliminar && eliminarMutation.mutate({ tipo: aEliminar.tipo, id: aEliminar.id })}
        tituloItem={`la foto ${aEliminar?.numero ?? ''}`}
        mensaje={<>¿Segura que querés eliminar <strong className="text-white">la foto {aEliminar?.numero}</strong> {aEliminar?.tipo === 'bio' ? 'del carrusel de la biografía' : 'de Momentos'}? Deja de mostrarse en la página. La imagen queda en la galería por si querés volver a usarla.</>}
        estaEliminando={eliminarMutation.isPending}
      />

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="flex items-center gap-3 font-principal text-3xl font-black text-white md:text-5xl">
            <UserRound className="text-[#d7f250] w-8 h-8 md:w-10 md:h-10 shrink-0" />
            <span className="mt-1 leading-none">Sobre mí</span>
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-gray-400">Las fotos y los textos de la página Sobre mí. Los textos se ven en la vista previa antes de guardarlos.</p>
        </div>
        <Link to="/sobre-mi" target="_blank" className={claseBotonBorde}><ExternalLink size={16} /> Ver la página</Link>
      </div>

      {/* Pestañas: las dos quedan montadas, así no se pierden los textos sin guardar al pasar a Fotos */}
      <div role="tablist" aria-label="Qué editar" className="mb-6 flex gap-1 border-b border-white/10">
        {(['fotos', 'textos'] as const).map((p) => (
          <button key={p} type="button" role="tab" id={`pestana-${p}`} aria-selected={pestana === p} aria-controls={`panel-${p}`} onClick={() => setPestana(p)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer ${pestana === p ? 'border-[#d7f250] text-white' : 'border-transparent text-gray-400 hover:text-white'}`}>
            {p === 'fotos' ? 'Fotos' : 'Textos'}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="panel-textos" aria-labelledby="pestana-textos" hidden={pestana !== 'textos'}>
        {data && (
          <TextosSobreMiAdmin
            textos={data.textos}
            foto={fotosBio[0]?.imagenUrl ?? FOTO_BIOGRAFIA_POR_DEFECTO}
            momentos={momentos.map((m) => m.imagenUrl)}
          />
        )}
      </div>

      <div role="tabpanel" id="panel-fotos" aria-labelledby="pestana-fotos" hidden={pestana !== 'fotos'}>
      {/* Carrusel de la biografía */}
      <section aria-labelledby="titulo-bio" className="mb-8 rounded-2xl border border-white/5 bg-zinc-900/60 p-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-4">
          <div>
            <h2 id="titulo-bio" className="font-principal text-xl font-black text-white">Fotos de la biografía</h2>
            <p className="mt-1 max-w-2xl text-sm text-gray-400">
              Pasan solas, en este orden, al lado de tu presentación. {fotosBio.length === 0 && 'Todavía se ve la foto de siempre. '}Conviene que sean verticales (1080 × 1350 px).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-gray-500 tabular-nums">{fotosBio.length} de {MAXIMO_FOTOS_BIOGRAFIA} fotos</span>
            <button type="button" onClick={() => setGaleriaPara('foto')} disabled={bioLleno || subiendoBio > 0} className={claseBotonBorde}><Images size={16} /> Galería</button>
            <label className={`${claseBotonLima} ${bioLleno || subiendoBio > 0 ? 'opacity-40 pointer-events-none' : 'cursor-pointer'}`}>
              {subiendoBio > 0 ? <><Loader2 size={16} className="animate-spin" /> Subiendo…</> : <><Upload size={16} /> Subir fotos</>}
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Subir fotos de la biografía" disabled={bioLleno || subiendoBio > 0}
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={(e) => { const archivos = Array.from(e.target.files ?? []); e.target.value = ''; if (archivos.length) void agregarBio(archivos); }} />
            </label>
          </div>
        </div>
        <ol className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin] [scrollbar-color:#3f3f46_transparent]">
          {fotosBio.map((foto, i) => (
            <li key={foto.id} className="relative w-32 shrink-0 overflow-hidden rounded-xl border border-white/5">
              <img src={recortarCloudinary(foto.imagenUrl, 300, '4:5')} alt={`Foto ${i + 1} del carrusel`} className="aspect-[4/5] w-full object-cover" />
              <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 font-principal text-sm text-[#d7f250] tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1">
                <div className="flex gap-1">
                  <button type="button" onClick={() => moverBio(i, -1)} disabled={i === 0 || ordenarBioMutation.isPending} aria-label={`Mover la foto ${i + 1} antes`} title="Antes" className={`${claseBotonChico} hover:bg-[#d7f250] hover:text-black`}><ArrowLeft size={14} /></button>
                  <button type="button" onClick={() => moverBio(i, 1)} disabled={i === fotosBio.length - 1 || ordenarBioMutation.isPending} aria-label={`Mover la foto ${i + 1} después`} title="Después" className={`${claseBotonChico} hover:bg-[#d7f250] hover:text-black`}><ArrowRight size={14} /></button>
                </div>
                <button type="button" onClick={() => setAEliminar({ tipo: 'bio', id: foto.id, numero: i + 1 })} aria-label={`Eliminar la foto ${i + 1} del carrusel`} title="Eliminar" className={`${claseBotonChico} hover:bg-red-500 hover:text-white`}><Trash2 size={14} /></button>
              </div>
            </li>
          ))}
          {fotosBio.length === 0 && subiendoBio === 0 && (
            <li className="relative w-32 shrink-0 overflow-hidden rounded-xl border-2 border-dashed border-white/10">
              <img src={recortarCloudinary(FOTO_BIOGRAFIA_POR_DEFECTO, 300, '4:5')} alt="Foto de siempre" className="aspect-[4/5] w-full object-cover opacity-50" />
              <span className="absolute inset-x-2 bottom-2 rounded-full bg-black/70 px-2 py-1 text-center text-[11px] font-bold text-white">La de siempre</span>
            </li>
          )}
          {Array.from({ length: subiendoBio }, (_, i) => (
            <li key={`subiendo-bio-${i}`} className="grid w-32 shrink-0 aspect-[4/5] place-items-center rounded-xl border-2 border-dashed border-white/10">
              <Loader2 className="w-6 h-6 animate-spin text-[#d7f250]" />
            </li>
          ))}
        </ol>
      </section>

      {/* Momentos */}
      <section aria-labelledby="titulo-momentos" className="border-t border-white/10 pt-6">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 mb-5">
          <div>
            <h2 id="titulo-momentos" className="font-principal text-2xl font-black text-white md:text-3xl">Momentos</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-400">
              Cada foto va en una sección (#). En la página aparece un círculo por cada # que uses, y si una sección se queda sin fotos, desaparece.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3 xl:flex-nowrap xl:shrink-0">
            <span className="self-center text-xs text-gray-500 tabular-nums">{momentos.length} de {MAXIMO_MOMENTOS} fotos</span>
            <div>
              <label htmlFor="seccion-nueva" className="mb-1.5 block text-xs font-bold text-gray-400">Sección de las fotos nuevas</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[#d7f250]">#</span>
                <input id="seccion-nueva" list="secciones-momentos" value={seccionNueva} onChange={(e) => setSeccionNueva(e.target.value)} maxLength={40}
                  className={`${campoAdmin} !pl-8 w-48`} aria-invalid={!seccionOk} />
              </div>
            </div>
            <button type="button" onClick={() => setGaleriaPara('momento')} disabled={lleno || subiendo > 0 || !seccionOk} className={claseBotonBorde}><Images size={16} /> Galería</button>
            <label className={`${claseBotonLima} ${lleno || subiendo > 0 || !seccionOk ? 'opacity-40 pointer-events-none' : 'cursor-pointer'}`}>
              {subiendo > 0 ? <><Loader2 size={16} className="animate-spin" /> Subiendo…</> : <><Upload size={16} /> Subir fotos</>}
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Subir fotos a Momentos" disabled={lleno || subiendo > 0 || !seccionOk}
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={(e) => { const archivos = Array.from(e.target.files ?? []); e.target.value = ''; if (archivos.length) void agregar(archivos); }} />
            </label>
          </div>
        </div>
        <datalist id="secciones-momentos">{secciones.map((s) => <option key={s} value={s} />)}</datalist>

        {momentos.length === 0 && subiendo === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-white/10 p-8 text-center">
            <p className="font-bold text-white">Todavía no hay fotos en Momentos</p>
            <p className="text-sm text-gray-500 mt-2">Mientras no cargues ninguna, la página no muestra la galería.</p>
          </div>
        ) : (
          <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {momentos.map((foto, i) => (
              <li key={foto.id} className="flex flex-col overflow-hidden rounded-xl border border-white/5 bg-zinc-900">
                <div className="relative">
                  <img src={recortarCloudinary(foto.imagenUrl, 400)} alt={foto.texto ?? `Foto ${i + 1}`} className="aspect-square w-full object-cover" />
                  <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 font-principal text-sm text-[#d7f250] tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                  <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1">
                    <div className="flex gap-1">
                      <button type="button" onClick={() => mover(i, -1)} disabled={i === 0 || ordenarMutation.isPending} aria-label={`Mover la foto ${i + 1} antes`} title="Antes" className={`${claseBotonChico} hover:bg-[#d7f250] hover:text-black`}><ArrowLeft size={14} /></button>
                      <button type="button" onClick={() => mover(i, 1)} disabled={i === momentos.length - 1 || ordenarMutation.isPending} aria-label={`Mover la foto ${i + 1} después`} title="Después" className={`${claseBotonChico} hover:bg-[#d7f250] hover:text-black`}><ArrowRight size={14} /></button>
                    </div>
                    <button type="button" onClick={() => setAEliminar({ tipo: 'momento', id: foto.id, numero: i + 1 })} aria-label={`Eliminar la foto ${i + 1}`} title="Eliminar" className={`${claseBotonChico} hover:bg-red-500 hover:text-white`}><Trash2 size={14} /></button>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 p-2">
                  <div className="relative">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#d7f250]">#</span>
                    <input key={`s-${foto.id}-${foto.seccion}`} list="secciones-momentos" defaultValue={foto.seccion} maxLength={40} aria-label={`Sección de la foto ${i + 1}`}
                      onBlur={(e) => guardarCampo(foto, 'seccion', e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                      className="w-full rounded-lg border border-white/10 bg-black/40 py-1.5 pl-6 pr-2 text-xs font-bold text-white focus:border-[#d7f250] focus:outline-none" />
                  </div>
                  <input key={`t-${foto.id}-${foto.texto ?? ''}`} defaultValue={foto.texto ?? ''} maxLength={120} placeholder="Texto (opcional)" aria-label={`Texto de la foto ${i + 1}`}
                    onBlur={(e) => guardarCampo(foto, 'texto', e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                    className="w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white placeholder:text-gray-500 focus:border-[#d7f250] focus:outline-none" />
                </div>
              </li>
            ))}
            {Array.from({ length: subiendo }, (_, i) => (
              <li key={`subiendo-${i}`} className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-white/10">
                <Loader2 className="w-6 h-6 animate-spin text-[#d7f250]" />
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 text-xs text-gray-500">
          Las fotos se ven cuadradas en la grilla, centradas en la persona; al tocarlas en la página se ven enteras.
        </p>
      </section>
      </div>
    </div>
  );
};
