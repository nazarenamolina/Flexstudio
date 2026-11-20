import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, Images, Loader2, Trash2, TrendingUp, Upload } from 'lucide-react';
import {
  obtenerProgresosRequest, crearProgresoRequest, ordenarProgresosRequest, eliminarProgresoRequest,
  MAXIMO_FOTOS_PROGRESO, MEDIDA_PROGRESO, type FotoProgreso,
} from '../../../api/progresos';
import { GaleriaModal } from '../../../components/GaleriaModal';
import { ConfirmarEliminarModal } from '../../../components/ConfirmarEliminarModal';
import { optimizarCloudinary } from '../../../imagenes';
import { prepararImagen } from '../../../prepararImagen';

const claseBotonChico = 'p-1.5 rounded-lg bg-black/60 text-white/80 backdrop-blur transition-colors cursor-pointer disabled:opacity-20 disabled:pointer-events-none';

/** Fotos del carrusel de progresos de la home: se suben, se ordenan y se borran. Sin textos. */
export const ProgresosAdmin = () => {
  const queryClient = useQueryClient();
  const { data: fotos = [], isLoading } = useQuery({ queryKey: ['progresos'], queryFn: obtenerProgresosRequest });
  const [galeriaAbierta, setGaleriaAbierta] = useState(false);
  const [aEliminar, setAEliminar] = useState<{ foto: FotoProgreso; numero: number } | null>(null);
  const [subiendo, setSubiendo] = useState(0);

  const refrescar = () => queryClient.invalidateQueries({ queryKey: ['progresos'] });
  const lleno = fotos.length >= MAXIMO_FOTOS_PROGRESO;

  /** Sube de a una para respetar el límite y el orden en que se eligieron. */
  const agregar = async (imagenes: (File | string)[]) => {
    const lugar = MAXIMO_FOTOS_PROGRESO - fotos.length;
    if (imagenes.length > lugar) toast.error(`Entran ${lugar} fotos más: se agregan las primeras.`);
    const aSubir = imagenes.slice(0, Math.max(lugar, 0));
    setSubiendo(aSubir.length);
    let agregadas = 0;
    try {
      for (const imagen of aSubir) {
        const datos = new FormData();
        if (imagen instanceof File) datos.append('imagen', await prepararImagen(imagen));
        else datos.append('imagenUrl', imagen);
        await crearProgresoRequest(datos);
        agregadas++;
        setSubiendo((n) => n - 1);
      }
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'No se pudo agregar la foto');
    } finally {
      setSubiendo(0);
      if (agregadas) toast.success(agregadas === 1 ? 'Foto agregada' : `${agregadas} fotos agregadas`);
      refrescar();
    }
  };

  const ordenarMutation = useMutation({
    mutationFn: ordenarProgresosRequest,
    onMutate: async (ids: string[]) => {
      await queryClient.cancelQueries({ queryKey: ['progresos'] });
      const anterior = queryClient.getQueryData<FotoProgreso[]>(['progresos']);
      queryClient.setQueryData<FotoProgreso[]>(['progresos'], (lista = []) =>
        ids.map((id, orden) => ({ ...lista.find((f) => f.id === id)!, orden })));
      return { anterior };
    },
    onError: (error, _ids, contexto) => {
      queryClient.setQueryData(['progresos'], contexto?.anterior);
      toast.error(typeof error === 'string' ? error : 'No se pudo reordenar');
    },
    onSettled: refrescar,
  });

  const eliminarMutation = useMutation({
    mutationFn: (id: string) => eliminarProgresoRequest(id),
    onSuccess: () => { toast.success('Foto eliminada'); setAEliminar(null); refrescar(); },
    onError: (error) => toast.error(typeof error === 'string' ? error : 'No se pudo eliminar la foto'),
  });

  const mover = (indice: number, direccion: -1 | 1) => {
    const ids = fotos.map((f) => f.id);
    const destino = indice + direccion;
    if (destino < 0 || destino >= ids.length) return;
    [ids[indice], ids[destino]] = [ids[destino], ids[indice]];
    ordenarMutation.mutate(ids);
  };

  return (
    <section aria-labelledby="titulo-progresos" className="border-t border-white/10 pt-6">
      <GaleriaModal
        isOpen={galeriaAbierta}
        onClose={() => setGaleriaAbierta(false)}
        onSelectImagen={(url) => { setGaleriaAbierta(false); void agregar([url]); }}
      />
      <ConfirmarEliminarModal
        isOpen={aEliminar !== null}
        onClose={() => setAEliminar(null)}
        onConfirm={() => aEliminar && eliminarMutation.mutate(aEliminar.foto.id)}
        tituloItem={`la foto ${aEliminar?.numero ?? ''} de progresos`}
        mensaje={<>¿Segura que querés eliminar <strong className="text-white">la foto {aEliminar?.numero} de progresos</strong>? Deja de mostrarse en la home. La imagen queda en la galería por si querés volver a usarla.</>}
        estaEliminando={eliminarMutation.isPending}
      />

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
        <div>
          <h2 id="titulo-progresos" className="flex items-center gap-3 font-principal text-2xl font-black text-white md:text-3xl">
            <TrendingUp className="text-[#d7f250] w-7 h-7 shrink-0" />
            <span className="mt-1 leading-none">Progresos</span>
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-400">
            Fotos de antes y después que pasan solas en la home, debajo de "En clase". Subí cada imagen ya armada,
            vertical ({MEDIDA_PROGRESO.ancho} × {MEDIDA_PROGRESO.alto} px). Sin fotos, la sección no aparece.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-gray-500 tabular-nums">{fotos.length} de {MAXIMO_FOTOS_PROGRESO} fotos</span>
          <button
            type="button"
            onClick={() => setGaleriaAbierta(true)}
            disabled={lleno || subiendo > 0}
            className="flex items-center gap-2 rounded-full border border-white/20 px-4 py-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <Images size={16} /> Galería
          </button>
          <label className={`relative flex items-center gap-2 rounded-full bg-[#d7f250] px-4 py-3 text-xs font-black uppercase tracking-widest text-[#131313] transition-colors hover:bg-[#c4dd46] focus-within:ring-4 focus-within:ring-[#d7f250]/30 ${lleno || subiendo > 0 ? 'opacity-40 pointer-events-none' : 'cursor-pointer'}`}>
            {subiendo > 0 ? <><Loader2 size={16} className="animate-spin" /> Subiendo…</> : <><Upload size={16} /> Subir fotos</>}
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              disabled={lleno || subiendo > 0}
              aria-label="Subir fotos de progreso"
              className="absolute inset-0 opacity-0 cursor-pointer"
              onChange={(e) => { const archivos = Array.from(e.target.files ?? []); e.target.value = ''; if (archivos.length) void agregar(archivos); }}
            />
          </label>
        </div>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-10"><Loader2 className="w-8 h-8 animate-spin text-[#d7f250]" /></div>
      ) : fotos.length === 0 && subiendo === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-white/10 p-8 text-center">
          <p className="font-bold text-white">Todavía no hay fotos de progreso</p>
          <p className="text-sm text-gray-500 mt-2">Mientras no cargues ninguna, la home no muestra esta sección.</p>
        </div>
      ) : (
        <ol className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 xl:grid-cols-10 gap-2.5">
          {fotos.map((foto, i) => (
            <li key={foto.id} className="group relative overflow-hidden rounded-xl border border-white/5 bg-zinc-900">
              <img src={optimizarCloudinary(foto.imagenUrl, 400)} alt={`Foto de progreso ${i + 1}`} className="aspect-[4/5] w-full object-cover" />
              <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 font-principal text-sm text-[#d7f250] tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1">
                <div className="flex gap-1">
                  <button type="button" onClick={() => mover(i, -1)} disabled={i === 0 || ordenarMutation.isPending} aria-label={`Mover la foto ${i + 1} antes`} title="Antes" className={`${claseBotonChico} hover:bg-[#d7f250] hover:text-black`}><ArrowLeft size={14} /></button>
                  <button type="button" onClick={() => mover(i, 1)} disabled={i === fotos.length - 1 || ordenarMutation.isPending} aria-label={`Mover la foto ${i + 1} después`} title="Después" className={`${claseBotonChico} hover:bg-[#d7f250] hover:text-black`}><ArrowRight size={14} /></button>
                </div>
                <button type="button" onClick={() => setAEliminar({ foto, numero: i + 1 })} aria-label={`Eliminar la foto ${i + 1}`} title="Eliminar" className={`${claseBotonChico} hover:bg-red-500 hover:text-white`}><Trash2 size={14} /></button>
              </div>
            </li>
          ))}
          {Array.from({ length: subiendo }, (_, i) => (
            <li key={`subiendo-${i}`} className="grid aspect-[4/5] place-items-center rounded-xl border-2 border-dashed border-white/10">
              <Loader2 className="w-6 h-6 animate-spin text-[#d7f250]" />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};
