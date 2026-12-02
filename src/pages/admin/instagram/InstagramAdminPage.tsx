import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, Camera, Check, ExternalLink, Loader2, Plus, Trash2, Unplug } from 'lucide-react';
import {
  obtenerEstadoInstagramRequest, obtenerUrlConexionRequest, desconectarInstagramRequest,
  obtenerFotosInstagramRequest, ordenarFotosInstagramRequest, quitarFotoInstagramRequest, encuadrarFotoInstagramRequest,
  MAXIMO_FOTOS_INSTAGRAM, FOTOS_EN_EL_HOME, type FotoInstagram,
} from '../../../api/instagram';
import { ConfirmarEliminarModal } from '../../../components/ConfirmarEliminarModal';
import { recortarCloudinary } from '../../../imagenes';
import { acomodarMosaico, fotosDelMosaico, imagenFoto, nombreLugar, type Encuadre } from '../../../mosaicoInstagram';
import { EditorEncuadre } from './EditorEncuadre';
import { PublicacionesModal } from './PublicacionesModal';

const claseBotonBorde = 'flex items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer';
const claseBotonLima = 'flex items-center justify-center gap-2 rounded-full bg-[#d7f250] px-5 py-3 text-xs font-black uppercase tracking-widest text-[#131313] transition-colors hover:bg-[#c4dd46] disabled:opacity-40 disabled:pointer-events-none cursor-pointer';

/** Lo que vuelve en ?motivo= cuando la conexión no salió. */
const MOTIVOS: Record<string, string> = {
  cancelado: 'Cancelaste la conexión en Meta. Podés volver a intentarlo cuando quieras.',
  estado: 'El enlace para conectar venció. Tocá "Conectar Instagram" de nuevo.',
  'sin-cuenta': 'Meta no compartió ninguna cuenta de Instagram. Al conectar, elegí la cuenta de Flex Studio.',
  meta: 'Meta no aceptó la conexión. Probá de nuevo en un rato.',
};

/** Admin de Instagram: conectar la cuenta y elegir qué publicaciones se ven en "En clase" del home. */
export const InstagramAdminPage = () => {
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [aQuitar, setAQuitar] = useState<{ id: string; numero: number } | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  // Foto abierta en el editor (por defecto, la primera).
  const [seleccion, setSeleccion] = useState<string | null>(null);
  // Encuadre que se está moviendo en el editor (sin guardar): el mosaico lo muestra en vivo.
  const [borrador, setBorrador] = useState<{ id: string; enc: Encuadre | null } | null>(null);
  const abrir = (id: string) => { setSeleccion(id); setBorrador(null); };

  const estadoQuery = useQuery({ queryKey: ['instagram', 'estado'], queryFn: obtenerEstadoInstagramRequest });
  const conectado = !!estadoQuery.data?.conectado;
  const fotosQuery = useQuery({ queryKey: ['instagram', 'fotos'], queryFn: obtenerFotosInstagramRequest });
  const fotos = fotosQuery.data ?? [];
  const lleno = fotos.length >= MAXIMO_FOTOS_INSTAGRAM;

  // Resultado de la vuelta desde Meta (?instagram=ok|error&motivo=...): se avisa una vez y se limpia la URL.
  useEffect(() => {
    const resultado = params.get('instagram');
    if (!resultado) return;
    if (resultado === 'ok') toast.success('Instagram conectado');
    else toast.error(MOTIVOS[params.get('motivo') ?? ''] ?? 'No se pudo conectar Instagram. Probá de nuevo.', { duration: 7000 });
    setParams({}, { replace: true });
    void queryClient.invalidateQueries({ queryKey: ['instagram'] });
  }, [params, setParams, queryClient]);

  const refrescarFotos = () => queryClient.invalidateQueries({ queryKey: ['instagram'] });

  const conectarMutation = useMutation({
    mutationFn: obtenerUrlConexionRequest,
    onSuccess: (url) => { window.location.href = url; },
    onError: (error) => toast.error(typeof error === 'string' ? error : 'No se pudo empezar la conexión'),
  });

  const desconectarMutation = useMutation({
    mutationFn: desconectarInstagramRequest,
    onSuccess: () => { toast.success('Instagram desconectado'); refrescarFotos(); },
    onError: (error) => toast.error(typeof error === 'string' ? error : 'No se pudo desconectar'),
  });

  const ordenarMutation = useMutation({
    mutationFn: ordenarFotosInstagramRequest,
    onMutate: async (ids: string[]) => {
      await queryClient.cancelQueries({ queryKey: ['instagram', 'fotos'] });
      const anterior = queryClient.getQueryData<FotoInstagram[]>(['instagram', 'fotos']);
      queryClient.setQueryData<FotoInstagram[]>(['instagram', 'fotos'], (lista) => lista && ids.map((id, orden) => ({ ...lista.find((f) => f.id === id)!, orden })));
      return anterior;
    },
    onError: (error, _ids, anterior) => {
      queryClient.setQueryData(['instagram', 'fotos'], anterior);
      toast.error(typeof error === 'string' ? error : 'No se pudo reordenar');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['instagram', 'fotos'] }),
  });

  const quitarMutation = useMutation({
    mutationFn: quitarFotoInstagramRequest,
    onSuccess: () => { toast.success('Foto quitada del home'); setAQuitar(null); refrescarFotos(); },
    onError: (error) => toast.error(typeof error === 'string' ? error : 'No se pudo quitar la foto'),
  });

  const encuadrarMutation = useMutation({
    mutationFn: ({ id, encuadre }: { id: string; encuadre: Encuadre | null }) =>
      encuadrarFotoInstagramRequest(id, encuadre ?? { x: null, y: null, zoom: null }),
    onSuccess: (_r, { encuadre }) => {
      toast.success(encuadre ? 'Encuadre guardado' : 'Encuadre automático');
      void queryClient.invalidateQueries({ queryKey: ['instagram', 'fotos'] });
    },
    onError: (error) => toast.error(typeof error === 'string' ? error : 'No se pudo guardar el encuadre'),
  });

  // Mosaico tal cual se ve en el inicio (con muestras si hay menos de 6) y dónde cayó cada foto.
  const fotosVista = fotos.map((f) => (borrador?.id === f.id
    ? { ...f, encuadreX: borrador.enc?.x ?? null, encuadreY: borrador.enc?.y ?? null, encuadreZoom: borrador.enc?.zoom ?? null } : f));
  const { conAlta, lugares } = acomodarMosaico(fotosDelMosaico(fotosVista));
  const lugarDe = new Map(lugares.map(({ foto, lugar }) => [foto.id, lugar]));
  const enEspera = fotos.slice(FOTOS_EN_EL_HOME);
  const indiceElegida = Math.max(0, fotos.findIndex((f) => f.id === seleccion));
  const elegida = fotos[indiceElegida];

  const mover = (indice: number, direccion: -1 | 1) => {
    const ids = fotos.map((f) => f.id);
    const destino = indice + direccion;
    if (destino < 0 || destino >= ids.length) return;
    [ids[indice], ids[destino]] = [ids[destino], ids[indice]];
    ordenarMutation.mutate(ids);
  };

  if (estadoQuery.isLoading) {
    return <div className="min-h-[60vh] grid place-items-center"><Loader2 className="w-10 h-10 animate-spin text-[#d7f250]" /></div>;
  }
  const estado = estadoQuery.data;

  return (
    <div className="max-w-7xl mx-auto pb-8">
      <PublicacionesModal isOpen={modalAbierto} onClose={() => setModalAbierto(false)} usuario={estado?.usuario ?? null} cupo={MAXIMO_FOTOS_INSTAGRAM - fotos.length} />
      <ConfirmarEliminarModal
        isOpen={aQuitar !== null}
        onClose={() => setAQuitar(null)}
        onConfirm={() => aQuitar && quitarMutation.mutate(aQuitar.id)}
        tituloItem={`la foto ${aQuitar?.numero ?? ''}`}
        titulo="Quitar del home"
        textoConfirmar="Quitar"
        mensaje={<>¿Querés quitar <strong className="text-white">la foto {aQuitar?.numero}</strong> del home? En Instagram sigue publicada; la podés volver a elegir cuando quieras.</>}
        estaEliminando={quitarMutation.isPending}
      />

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="flex items-center gap-3 font-principal text-3xl font-black text-white md:text-5xl">
            <Camera className="text-[#d7f250] w-8 h-8 md:w-10 md:h-10 shrink-0" />
            <span className="mt-1 leading-none">Instagram</span>
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-gray-400">
            Elegí qué publicaciones se ven en la sección "En clase" del inicio. Las fotos se copian a la web, así que siguen viéndose aunque desconectes la cuenta.
          </p>
        </div>
        <Link to="/" target="_blank" className={`${claseBotonBorde} shrink-0 whitespace-nowrap self-start`}><ExternalLink size={16} /> Ver el inicio</Link>
      </div>

      {/* Conexión */}
      <section aria-labelledby="titulo-conexion" className="mb-8 rounded-2xl border border-white/5 bg-zinc-900/60 p-5">
        <h2 id="titulo-conexion" className="sr-only">Conexión</h2>
        {!estado?.configurado ? (
          <div>
            <p className="font-bold text-white">Falta configurar la app de Meta en el servidor</p>
            <p className="mt-1 text-sm text-gray-400">Cuando estén cargados los datos de la app, acá vas a poder conectar la cuenta.</p>
          </div>
        ) : conectado ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#d7f250] text-[#131313]"><Check size={20} /></span>
              <div>
                <p className="font-bold text-white">Conectado como @{estado.usuario}</p>
                {estado.fechaConexion && <p className="text-xs text-gray-500">Desde el {new Date(estado.fechaConexion).toLocaleDateString('es-AR')}</p>}
              </div>
            </div>
            <button type="button" onClick={() => desconectarMutation.mutate()} disabled={desconectarMutation.isPending} className={claseBotonBorde}>
              {desconectarMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Unplug size={16} />} Desconectar
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-bold text-white">La cuenta todavía no está conectada</p>
              <p className="mt-1 max-w-2xl text-sm text-gray-400">
                Te lleva a Meta para dar permiso de solo lectura: la web puede ver tus publicaciones, nunca publicar ni tocar mensajes. Iniciá sesión con la cuenta que administra el Instagram de Flex Studio.
              </p>
            </div>
            <button type="button" onClick={() => conectarMutation.mutate()} disabled={conectarMutation.isPending} className={`${claseBotonLima} shrink-0`}>
              {conectarMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />} Conectar Instagram
            </button>
          </div>
        )}
      </section>

      {/* Fotos elegidas: el mosaico del inicio y el editor de la foto abierta */}
      <section aria-labelledby="titulo-elegidas" className="mb-8">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h2 id="titulo-elegidas" className="font-principal text-2xl font-black text-white md:text-3xl">En el inicio</h2>
            <p className="mt-1 max-w-3xl text-sm text-gray-400">
              Así se ve el mosaico. Cada foto va sola al lugar donde mejor entra: las verticales al lugar alto y las horizontales a los chicos. Tocá una para elegir qué parte se ve o cambiar el orden.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 tabular-nums whitespace-nowrap">{fotos.length} de {MAXIMO_FOTOS_INSTAGRAM} fotos</span>
            {conectado && fotos.length > 0 && (
              <button type="button" onClick={() => setModalAbierto(true)} disabled={lleno} title={lleno ? 'Llegaste al máximo: quitá una foto para sumar otra' : undefined}
                className={`${claseBotonLima} whitespace-nowrap`}><Plus size={16} /> Agregar desde Instagram</button>
            )}
          </div>
        </div>
        {fotos.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-white/10 p-8 text-center">
            <p className="font-bold text-white">Todavía no elegiste fotos</p>
            <p className="text-sm text-gray-500 mt-2">{conectado ? 'Mientras tanto, el inicio muestra fotos de muestra.' : 'Conectá la cuenta para elegir publicaciones.'}</p>
            {conectado && (
              <button type="button" onClick={() => setModalAbierto(true)} className={`${claseBotonLima} mx-auto mt-5`}><Plus size={16} /> Agregar desde Instagram</button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            {/* Vista previa: se estira a la altura del editor para no dejar espacio vacío. */}
            <div className="flex flex-col rounded-2xl border border-white/5 bg-black/50 p-3">
              <p className="mb-2 flex justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-gray-500"><span>Vista previa del inicio</span><span>Computadora</span></p>
              <div className={`mosaico-escritorio grid flex-1 grid-cols-4 [grid-template-rows:repeat(3,minmax(clamp(58px,7.5vw,104px),1fr))] gap-1.5 ${conAlta ? 'mosaico-con-alta' : 'mosaico-sin-alta'}`}>
                {lugares.map(({ foto, lugar }) => {
                  const numero = fotos.findIndex((f) => f.id === foto.id) + 1;
                  const imagen = imagenFoto(foto, lugar, 0.5);
                  const contenido = <img src={imagen.src} style={imagen.style} alt="" className="absolute inset-0 h-full w-full object-cover" />;
                  return foto.muestra ? (
                    <div key={foto.id} style={{ gridArea: lugar }} className="relative overflow-hidden rounded-xl bg-[#333] opacity-35">
                      {contenido}
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[9px] font-bold uppercase text-white">Muestra</span>
                    </div>
                  ) : (
                    <button key={foto.id} type="button" onClick={() => abrir(foto.id)} style={{ gridArea: lugar }} aria-label={`Foto ${numero}`} aria-pressed={foto.id === elegida?.id}
                      className={`relative overflow-hidden rounded-xl bg-[#333] cursor-pointer outline-offset-2 ${foto.id === elegida?.id ? 'outline-[3px] outline outline-[#d7f250]' : 'hover:opacity-90'}`}>
                      {contenido}
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-black/65 px-2 py-0.5 font-principal text-xs text-[#d7f250] tabular-nums">{String(numero).padStart(2, '0')}</span>
                    </button>
                  );
                })}
                <div style={{ gridArea: 'ig' }} className="flex flex-col justify-end rounded-xl bg-[#d7f250] p-2.5 text-[#161616]">
                  <span className="font-cursiva text-sm leading-none">seguime en</span>
                  <span className="font-principal text-lg font-bold uppercase leading-none">Instagram</span>
                </div>
              </div>
              {enEspera.length > 0 && (
                <div className="mt-3">
                  <p className="mb-2 text-xs text-gray-500">En espera: se muestran cuando quites alguna de las 6 primeras o las pases adelante.</p>
                  <ol className="flex flex-wrap gap-2">
                    {enEspera.map((foto, i) => (
                      <li key={foto.id}>
                        <button type="button" onClick={() => abrir(foto.id)} aria-label={`Foto ${FOTOS_EN_EL_HOME + i + 1}`} aria-pressed={foto.id === elegida?.id}
                          className={`relative block h-14 w-14 overflow-hidden rounded-lg cursor-pointer ${foto.id === elegida?.id ? 'ring-2 ring-[#d7f250]' : 'opacity-60 hover:opacity-100'}`}>
                          <img src={recortarCloudinary(foto.imagenUrl, 160)} alt="" className="h-full w-full object-cover" />
                          <span className="absolute left-1 top-1 rounded-full bg-black/65 px-1.5 font-principal text-[10px] text-[#d7f250]">{FOTOS_EN_EL_HOME + i + 1}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            {elegida && (
              <div className="rounded-2xl border border-white/5 bg-zinc-900/60 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="font-principal text-xl font-black text-white">Foto {String(indiceElegida + 1).padStart(2, '0')}</h3>
                  <span className="rounded-full bg-[#d7f250]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#d7f250]">
                    {lugarDe.has(elegida.id) ? nombreLugar(lugarDe.get(elegida.id)!) : 'En espera'}
                  </span>
                </div>
                <EditorEncuadre
                  key={`${elegida.id}-${lugarDe.get(elegida.id) ?? 'c1'}-${elegida.encuadreX}-${elegida.encuadreY}-${elegida.encuadreZoom}`}
                  foto={elegida}
                  lugar={lugarDe.get(elegida.id) ?? 'c1'}
                  guardando={encuadrarMutation.isPending}
                  onCambio={(enc) => setBorrador({ id: elegida.id, enc })}
                  onGuardar={(encuadre) => encuadrarMutation.mutate({ id: elegida.id, encuadre })}
                />
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 sm:flex sm:flex-wrap sm:justify-between">
                  <div className="contents sm:flex sm:gap-2">
                    <button type="button" onClick={() => mover(indiceElegida, -1)} disabled={indiceElegida === 0 || ordenarMutation.isPending}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-gray-200 transition-colors hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"><ArrowLeft size={14} /> Antes</button>
                    <button type="button" onClick={() => mover(indiceElegida, 1)} disabled={indiceElegida === fotos.length - 1 || ordenarMutation.isPending}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-gray-200 transition-colors hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none cursor-pointer">Después <ArrowRight size={14} /></button>
                  </div>
                  <div className="contents sm:flex sm:gap-2">
                    <a href={elegida.enlace} target="_blank" rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-gray-200 transition-colors hover:bg-white/10"><ExternalLink size={14} /> Ver en Instagram</a>
                    <button type="button" onClick={() => setAQuitar({ id: elegida.id, numero: indiceElegida + 1 })}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-gray-200 transition-colors hover:bg-red-500 hover:text-white cursor-pointer"><Trash2 size={14} /> Quitar</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
