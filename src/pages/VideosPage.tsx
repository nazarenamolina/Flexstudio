import { useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useClaseDetalle, type VideoClase } from "../hooks/useClaseDetalle";
import { useAuthStore } from "../store/authStore";
import { useCartStore } from "../store/cartStore";
import { useMoneda } from "../hooks/useMoneda";
import { Play, Loader2, Video, CheckCircle, Check, AlertTriangle, RotateCcw, Lock, ChevronDown, ChevronLeft, ChevronRight, ArrowLeft, ShoppingCart, ListVideo, X } from "lucide-react";
import { formatearFecha, nombreModulo, type ModuloConEstado } from "../modulos";
import { formatearPrecio, precioEn } from "../precios";
import MuxPlayer from "@mux/mux-player-react";
import { mensajeDeError } from "../api/errores";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { tituloVisible } from "../titulos";
import { contenedorPublico } from "../components/TituloSeccion";

const dosDigitos = (n: number) => String(n).padStart(2, '0');
const nombreCorto = (m: { numero: number; titulo?: string | null }) => m.titulo?.trim() || `Mes ${m.numero}`;

const claseBotonNav = 'flex min-w-0 items-center gap-3 rounded-2xl px-5 py-3.5 font-principal font-bold uppercase tracking-wide transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none';
const claseBotonLima = 'inline-flex items-center justify-center gap-2 rounded-2xl bg-[#d7f250] px-6 py-3 font-principal font-bold uppercase text-[#161616] transition-colors hover:bg-white cursor-pointer max-w-full';

/** Texto chico arriba y título abajo, para los botones Anterior / Siguiente. */
const TextoNav = ({ arriba, abajo }: { arriba: string; abajo: string }) => (
  <span className="flex min-w-0 flex-1 flex-col items-start overflow-hidden leading-tight">
    <small className="max-w-full truncate font-sans text-xs font-semibold normal-case tracking-normal opacity-75">{arriba}</small>
    <span className="max-w-[260px] truncate text-base max-sm:max-w-full">{abajo}</span>
  </span>
);

export const VideosPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    clase,
    cargando,
    error,
    videoActivo,
    setVideoActivo,
    credencialesSeguras,
    cargandoVideo,
    errorVideo,
    renovarCredenciales,
    alEmpezarReproduccion,
    videosCompletados,
    marcarCompletado
  } = useClaseDetalle(id);

  useTituloPagina(clase && tituloVisible(clase.titulo));

  // El admin llega desde el panel: vuelve ahí, porque no tiene "Mis clases".
  const esAdmin = useAuthStore((state) => state.usuario?.rol === 'ADMIN');
  const rutaVolver = esAdmin ? '/admin/categorias' : '/mis-clases';
  const textoVolver = esAdmin ? 'Volver al panel' : 'Mis clases';

  const { moneda, cargandoMoneda } = useMoneda();
  const addToCart = useCartStore((state) => state.addToCart);
  const idEnCarrito = useCartStore((state) => state.cartItems[0]?.id);

  // Posición del video: si hay que pedir un token nuevo (venció o falló), sigue desde ahí.
  const posicionRef = useRef(0);
  const [reanudar, setReanudar] = useState<{ idVideo: string; segundos: number } | null>(null);
  const renovarDesdeDondeIba = () => {
    if (videoActivo) setReanudar({ idVideo: videoActivo.id, segundos: posicionRef.current });
    renovarCredenciales();
  };
  // Video que terminó de verse: sobre el reproductor se ofrece pasar al siguiente.
  const [terminado, setTerminado] = useState<string | null>(null);
  // Meses abiertos o cerrados a mano. Sin elegir, solo está abierto el del video que se está viendo.
  const [plegados, setPlegados] = useState<Record<string, boolean>>({});
  // Menú lateral con los videos (solo en el celular).
  const [menuAbierto, setMenuAbierto] = useState(false);
  useEffect(() => {
    if (!menuAbierto) return;
    const cerrarConEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuAbierto(false); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', cerrarConEscape);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', cerrarConEscape); };
  }, [menuAbierto]);
  // Descripción completa en el celular (ahí se muestra cortada).
  const [descripcionAbierta, setDescripcionAbierta] = useState(false);

  const inicio = reanudar && reanudar.idVideo === videoActivo?.id && reanudar.segundos > 0 ? reanudar.segundos : undefined;
  // Un solo reintento automático hasta que el video vuelva a cargar bien: si el error no era del
  // token, no se entra en un bucle de pedir credenciales.
  const reintentoAutomaticoRef = useRef(false);
  useEffect(() => {
    posicionRef.current = 0;
  }, [videoActivo?.id]);

  // --- ESTADO: CARGANDO ---
  if (cargando) return (
    <div className="flex min-h-screen items-center justify-center" aria-busy>
      <Loader2 className="h-10 w-10 animate-spin text-[#161616]" />
    </div>
  );

  // --- ESTADO: ERROR ---
  if (error || !clase) return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div role="alert" className="flex max-w-md flex-col items-center gap-4 rounded-[22px] border border-[#e3e1d9] bg-white p-8 text-center">
        <Video className="h-10 w-10 text-[#5d5a52]" />
        <p className="font-medium text-[#161616]">
          {mensajeDeError(error, 'No pudimos cargar la clase. Revisá tu conexión e intentá de nuevo.')}
        </p>
        <Link to={rutaVolver} className="font-principal uppercase tracking-wide underline underline-offset-4 decoration-[#d7f250] decoration-2 hover:decoration-[#161616]">
          {textoVolver}
        </Link>
      </div>
    </div>
  );

  // Cálculos para la UI (el back manda los videos ordenados por mes y por orden)
  const videosOrdenados = clase.videos || [];
  const videoIndex = videosOrdenados.findIndex((v) => v.id === videoActivo?.id);
  const modulos = clase.modulos ?? [];
  const mesesVigentes = modulos.filter((m) => m.estado === 'VIGENTE');
  // Meses sin acceso vigente: vencidos, bloqueados o sin comprar (los que no tienen videos no se muestran).
  const mesesSinAcceso = esAdmin ? [] : modulos.filter((m) => m.estado !== 'VIGENTE' && m.estado !== 'NO_DISPONIBLE');
  const moduloActivo = modulos.find((m) => m.id === videoActivo?.idModulo);
  const videosDelMes = videosOrdenados.filter((v) => v.idModulo === videoActivo?.idModulo);
  const indiceEnElMes = videosDelMes.findIndex((v) => v.id === videoActivo?.id);
  const esUltimoDelMes = indiceEnElMes >= 0 && indiceEnElMes === videosDelMes.length - 1;
  const anteriorVideo = videoIndex > 0 ? videosOrdenados[videoIndex - 1] : undefined;
  const siguienteVideo = videoIndex >= 0 ? videosOrdenados[videoIndex + 1] : undefined;
  const siguienteEsOtroMes = !!siguienteVideo && siguienteVideo.idModulo !== videoActivo?.idModulo;
  const mesDe = (video: VideoClase) => modulos.find((m) => m.id === video.idModulo);
  // Al terminar el mes, el siguiente video puede ser del próximo mes o haber que comprarlo.
  const mesSiguiente = moduloActivo ? modulos.find((m) => m.numero > moduloActivo.numero && m.estado !== 'NO_DISPONIBLE') : undefined;
  const completadosVisibles = videosOrdenados.filter((v) => videosCompletados.has(v.id)).length;
  const descripcion = videoActivo?.descripcion || clase.descripcionDetallada || 'Sin descripción para este video.';
  const porcentaje = videosOrdenados.length ? Math.round((completadosVisibles / videosOrdenados.length) * 100) : 0;

  const elegirVideo = (video: VideoClase) => {
    setTerminado(null);
    setMenuAbierto(false);
    setDescripcionAbierta(false);
    setVideoActivo(video);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const agregarAlCarrito = (modulo: ModuloConEstado) => {
    const nombre = nombreModulo(modulo);
    const reemplaza = !!idEnCarrito && idEnCarrito !== modulo.id;
    addToCart({
      id: modulo.id,
      idCategoria: clase.id,
      titulo: clase.titulo,
      nombreModulo: nombre,
      precioArs: modulo.precioArs,
      precioUsd: modulo.precioUsd,
    });
    toast.success((t) => (
      <span className="flex items-center gap-3">
        {reemplaza ? `Se compra de a un mes: ahora tu carrito tiene "${nombre}".` : `Agregaste "${nombre}" al carrito.`}
        <button
          type="button"
          onClick={() => { toast.dismiss(t.id); navigate('/carrito'); }}
          className="shrink-0 rounded-full bg-[#d7f250] px-3 py-1 text-xs font-bold uppercase text-[#131313] cursor-pointer"
        >
          Ver carrito
        </button>
      </span>
    ), { duration: 5000 });
  };

  // --- UI PRINCIPAL ---
  return (
    <div className="min-h-screen">
      <div className={`${contenedorPublico} pt-[84px] pb-24 lg:pt-[76px]`}>


        {/* Encabezado: la clase manda, el video va debajo */}
        <Link to={rutaVolver} className="inline-flex items-center gap-2 text-sm text-[#5d5a52] transition-colors hover:text-[#161616]">
          <ArrowLeft size={16} /> {textoVolver}
        </Link>
        {/* El nombre de la clase ya lo vio en la tarjeta y en la página de la clase: acá solo lo leen los lectores de pantalla. */}
        <h1 className="sr-only">{tituloVisible(clase.titulo)}</h1>

        {/* Mes y título del video arriba de la grilla: así el panel de progreso arranca a la altura del reproductor */}
        {videoActivo && moduloActivo && (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs font-bold uppercase tracking-[0.12em]">
              <span className="rounded-full bg-[#d7f250] px-3 py-1.5 text-[#161616]">Mes {moduloActivo.numero} · {nombreCorto(moduloActivo)}</span>
              {indiceEnElMes >= 0 && <span className="text-[#5d5a52]">Video {indiceEnElMes + 1} de {videosDelMes.length}</span>}
            </div>
            <h2 className="mt-2 mb-3.5 font-principal text-[clamp(1.4rem,2vw,1.9rem)] font-bold uppercase leading-[1.05] text-[#161616]">{videoActivo.titulo}</h2>
          </>
        )}

        <div className="mt-1 grid grid-cols-1 items-start gap-x-8 gap-y-7 lg:grid-cols-[minmax(0,1fr)_400px]">

          {/* ================= REPRODUCTOR ================= */}
          <section aria-label="Reproductor" className="min-w-0 lg:col-start-1 lg:row-start-1">

            <div className="relative aspect-video w-full overflow-hidden rounded-[22px] bg-black shadow-[0_20px_50px_rgba(0,0,0,.18)] max-sm:-mx-2 max-sm:w-[calc(100%+1rem)] max-sm:rounded-2xl">
              {cargandoVideo ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#111]">
                  <Loader2 className="h-10 w-10 animate-spin text-[#d7f250]" />
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d7f250]">Validando acceso...</p>
                </div>
              ) : errorVideo ? (
                <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#111] p-6 text-center">
                  <AlertTriangle className="h-10 w-10 text-[#d7f250]" />
                  <p className="max-w-sm font-semibold text-white">
                    {mensajeDeError(errorVideo, 'No pudimos cargar este video.')}
                  </p>
                  <button type="button" onClick={renovarDesdeDondeIba} className={claseBotonLima}>
                    <RotateCcw size={16} /> Reintentar
                  </button>
                </div>
              ) : credencialesSeguras && videoActivo ? (
                <MuxPlayer
                  // Con tokens nuevos se monta un reproductor nuevo que arranca donde había quedado.
                  key={credencialesSeguras.tokens.playback}
                  streamType="on-demand"
                  playbackId={credencialesSeguras.playbackId}
                  tokens={credencialesSeguras.tokens}
                  startTime={inicio}
                  metadataVideoTitle={videoActivo.titulo || tituloVisible(clase.titulo)}
                  primaryColor="#ffffff"
                  accentColor="#d7f250"
                  onTimeUpdate={(e) => { posicionRef.current = (e.target as HTMLMediaElement).currentTime; }}
                  onError={() => {
                    // Lo más común es que el token venció (pausa larga): se pide uno nuevo una vez.
                    if (reintentoAutomaticoRef.current) return;
                    reintentoAutomaticoRef.current = true;
                    renovarDesdeDondeIba();
                  }}
                  onLoadedMetadata={() => { reintentoAutomaticoRef.current = false; }}
                  onPlay={alEmpezarReproduccion}
                  onEnded={() => { marcarCompletado(videoActivo.id); setTerminado(videoActivo.id); }}
                  style={{ width: '100%', height: '100%', aspectRatio: '16/9' }}
                >
                  <div slot="poster" className="absolute inset-0 h-full w-full cursor-pointer overflow-hidden bg-black">
                    {videoActivo.imagenUrl && (
                      <img src={videoActivo.imagenUrl} alt="" className="absolute inset-0 h-full w-full object-cover brightness-[0.55]" />
                    )}
                  </div>
                </MuxPlayer>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-[#111]">
                  <div className="flex flex-col items-center gap-3">
                    <div className="grid h-16 w-16 place-items-center rounded-full bg-white/10">
                      <Play size={28} className="ml-1 text-white" />
                    </div>
                    <p className="px-6 text-center text-sm text-gray-400">
                      {videosOrdenados.length > 0
                        ? 'Elegí un video para comenzar'
                        : modulos.some((m) => m.estado === 'VENCIDO')
                          ? 'Tu acceso a esta clase venció. Podés volver a comprar el mes que quieras ver.'
                          : 'Esta clase todavía no tiene videos disponibles.'}
                    </p>
                  </div>
                </div>
              )}
              {terminado === videoActivo?.id && (
                <div role="dialog" aria-label="Video terminado" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-[#161616]/90 p-6 text-center">
                  <CheckCircle className="h-12 w-12 text-[#d7f250]" />
                  {siguienteVideo ? (
                    <>
                      <p className="font-principal text-2xl uppercase text-white sm:text-3xl">
                        {esUltimoDelMes && moduloActivo ? `¡Terminaste el Mes ${moduloActivo.numero}!` : '¡Terminaste este video!'}
                      </p>
                      <button type="button" autoFocus onClick={() => elegirVideo(siguienteVideo)} className={claseBotonLima}>
                        <Play size={18} className="shrink-0" />
                        <span className="truncate">Ver siguiente: {siguienteVideo.titulo}</span>
                      </button>
                    </>
                  ) : esUltimoDelMes && moduloActivo && mesSiguiente && !esAdmin ? (
                    <>
                      <p className="font-principal text-2xl uppercase text-white sm:text-3xl">¡Terminaste el Mes {moduloActivo.numero}!</p>
                      <p className="text-white/80">Ya podés seguir con el Mes {mesSiguiente.numero}.</p>
                      <Link to={`/categorias/${clase.id}#meses`} className={claseBotonLima}>Ver el Mes {mesSiguiente.numero}</Link>
                    </>
                  ) : (
                    <>
                      <p className="font-principal text-2xl uppercase text-white sm:text-3xl">¡Terminaste la clase!</p>
                      <Link to={rutaVolver} className={claseBotonLima}>{textoVolver}</Link>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setTerminado(null)}
                    className="inline-flex items-center gap-2 font-principal text-sm uppercase tracking-wide text-white/80 underline underline-offset-4 hover:text-white cursor-pointer"
                  >
                    <RotateCcw size={14} /> Ver de nuevo
                  </button>
                </div>
              )}
            </div>

            {/* Anterior / Siguiente: muestran a qué video llevan */}
            {videoIndex >= 0 && (
              <div className="mt-4.5 flex justify-between gap-3">
                {/* En el primer video no hay Anterior: Siguiente queda solo, a la derecha (o a todo el ancho en el celular). */}
                {anteriorVideo && (
                  <button
                    type="button"
                    onClick={() => elegirVideo(anteriorVideo)}
                    className={`${claseBotonNav} text-[#161616] shadow-[inset_0_0_0_2px_#161616] hover:bg-[#161616] hover:text-white max-sm:flex-1`}
                  >
                    <ChevronLeft size={20} className="shrink-0" />
                    <TextoNav arriba="Anterior" abajo={anteriorVideo.titulo} />
                  </button>
                )}
                {siguienteVideo ? (
                  <button type="button" onClick={() => elegirVideo(siguienteVideo)} className={`${claseBotonNav} ml-auto justify-end bg-[#d7f250] text-[#161616] hover:bg-[#161616] hover:text-white max-sm:flex-1`}>
                    <TextoNav arriba={siguienteEsOtroMes ? `Pasar al Mes ${mesDe(siguienteVideo)?.numero ?? ''}` : 'Siguiente'} abajo={siguienteVideo.titulo} />
                    <ChevronRight size={20} className="shrink-0" />
                  </button>
                ) : mesSiguiente && !esAdmin ? (
                  <Link to={`/categorias/${clase.id}#meses`} className={`${claseBotonNav} ml-auto justify-end bg-[#d7f250] text-[#161616] hover:bg-[#161616] hover:text-white max-sm:flex-1`}>
                    <TextoNav arriba="Siguiente" abajo={`Sumar el Mes ${mesSiguiente.numero}`} />
                    <ChevronRight size={20} className="shrink-0" />
                  </Link>
                ) : (
                  <button type="button" disabled className={`${claseBotonNav} ml-auto justify-end bg-[#d7f250] text-[#161616] max-sm:flex-1`}>
                    <TextoNav arriba="Siguiente" abajo="Fin de la clase" />
                    <ChevronRight size={20} className="shrink-0" />
                  </button>
                )}
              </div>
            )}

            {/* Celular: el contenido de la clase se abre en un menú lateral */}
            <button
              type="button"
              onClick={() => setMenuAbierto(true)}
              aria-expanded={menuAbierto}
              aria-controls="contenido-clase"
              className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-[#e3e1d9] bg-white px-4 py-3.5 text-left lg:hidden cursor-pointer"
            >
              <ListVideo size={22} className="shrink-0 text-[#161616]" />
              <span className="min-w-0 flex-1">
                <b className="block font-principal text-base font-bold uppercase leading-tight text-[#161616]">Videos de la clase</b>
                <small className="text-xs text-[#5d5a52]">{completadosVisibles} de {videosOrdenados.length} vistos · {porcentaje}%</small>
              </span>
              <ChevronRight size={20} className="shrink-0 text-[#161616]" />
            </button>
          </section>

          {menuAbierto && (
            <div aria-hidden="true" onClick={() => setMenuAbierto(false)} className="fixed inset-0 z-[45] bg-black/50 lg:hidden" />
          )}

          {/* ================= TU PROGRESO Y MESES ================= */}
          {/* En la computadora es la columna derecha; en el celular, un menú lateral que entra desde la derecha. */}
          <aside
            id="contenido-clase"
            aria-label="Contenido de la clase"
            className={`flex flex-col overflow-hidden border-[#e3e1d9] bg-white lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-[76px] lg:max-h-[calc(100vh-92px)] lg:rounded-[22px] lg:border
              max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-50 max-lg:w-[88vw] max-lg:max-w-[400px] max-lg:rounded-l-[22px] max-lg:shadow-2xl max-lg:transition-transform max-lg:duration-300
              ${menuAbierto ? 'max-lg:translate-x-0' : 'max-lg:invisible max-lg:translate-x-full'}`}
          >
            <div className="border-b border-[#e3e1d9] px-5.5 pt-5.5 pb-4.5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-principal text-[22px] font-bold uppercase text-[#161616]">Tu progreso</h2>
                <button type="button" onClick={() => setMenuAbierto(false)} aria-label="Cerrar" className="-mr-2 rounded-full p-2 text-[#161616] hover:bg-[#f6f5f0] lg:hidden cursor-pointer">
                  <X size={22} />
                </button>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between text-[13px] text-[#5d5a52]">
                <span><b className="text-[#161616]">{completadosVisibles}</b> de {videosOrdenados.length} videos vistos</span>
                <span>{porcentaje}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#efede6]" role="progressbar" aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label="Videos vistos">
                <div className="h-full rounded-full bg-[#d7f250] transition-[width] duration-500" style={{ width: `${porcentaje}%` }} />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-3 pt-2.5 pb-3.5">
              {mesesVigentes.map((mes) => {
                const videosMes = videosOrdenados.filter((v) => v.idModulo === mes.id);
                const vistos = videosMes.filter((v) => videosCompletados.has(v.id)).length;
                const hecho = videosMes.length > 0 && vistos === videosMes.length;
                const abierto = plegados[mes.id] ?? mes.id === videoActivo?.idModulo;
                return (
                  <section key={mes.id} aria-label={nombreModulo(mes)} className="mt-1 first:mt-0">
                    <button
                      type="button"
                      onClick={() => setPlegados((p) => ({ ...p, [mes.id]: !abierto }))}
                      aria-expanded={abierto}
                      className="flex w-full items-center gap-3 rounded-[14px] px-2.5 py-3 text-left transition-colors hover:bg-[#f6f5f0] cursor-pointer"
                    >
                      <span className={`w-[34px] shrink-0 font-principal text-[26px] font-bold leading-none ${hecho ? 'text-[#5d5a52]' : 'text-[#161616]'}`}>{dosDigitos(mes.numero)}</span>
                      <span className="min-w-0 flex-1">
                        <b className="block truncate font-principal text-base font-bold uppercase leading-tight text-[#161616]">{nombreCorto(mes)}</b>
                        <small className="text-xs text-[#5d5a52]">
                          {hecho ? <span className="inline-flex items-center gap-1 font-bold text-[#161616]"><Check size={12} strokeWidth={3} /> Terminado</span> : `${vistos} de ${videosMes.length} vistos`}
                          {mes.fechaVencimiento && !esAdmin && ` · hasta el ${formatearFecha(mes.fechaVencimiento)}`}
                        </small>
                      </span>
                      <ChevronDown size={18} className={`shrink-0 text-[#5d5a52] transition-transform ${abierto ? 'rotate-180' : ''}`} />
                    </button>

                    {abierto && (
                      <ol className="pt-0.5 pb-2">
                        {videosMes.map((video, index) => {
                          const activo = videoActivo?.id === video.id;
                          const visto = videosCompletados.has(video.id);
                          return (
                            <li key={video.id}>
                              <button
                                type="button"
                                onClick={() => elegirVideo(video)}
                                aria-current={activo ? 'true' : undefined}
                                className={`flex w-full items-center gap-3 rounded-[14px] py-2.5 pr-2.5 pl-3 text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-[#161616]/20 ${activo ? 'bg-[#d7f250]' : 'hover:bg-[#f6f5f0]'}`}
                              >
                                <span className={`grid h-6.5 w-6.5 shrink-0 place-items-center rounded-full text-xs font-bold ${activo ? 'bg-[#161616] text-white' : visto ? 'bg-[#161616] text-[#d7f250]' : 'bg-[#efede6] text-[#161616]'}`}>
                                  {visto && !activo ? <Check size={12} strokeWidth={3} aria-label="Visto" /> : index + 1}
                                </span>
                                <span className="min-w-0 flex-1 text-sm font-semibold leading-tight text-[#161616]">
                                  <span className="line-clamp-2">{video.titulo}</span>
                                  {activo && <span className="mt-0.5 block text-[10px] font-extrabold uppercase tracking-[0.1em]">Estás viendo</span>}
                                </span>
                                <span className={`text-xs ${activo ? 'text-[#161616]' : 'text-[#5d5a52]'}`}>{video.duracionFormateada || '–'}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </section>
                );
              })}

              {mesesSinAcceso.length > 0 && (
                <>
                  <p className="mx-2.5 mt-3.5 mb-1.5 flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#5d5a52] after:h-px after:flex-1 after:bg-[#e3e1d9]">Próximos meses</p>
                  {mesesSinAcceso.map((mes) => {
                    const precio = precioEn(mes, moneda);
                    const enCarrito = idEnCarrito === mes.id;
                    return (
                      <div key={mes.id} className="mt-1">
                        <div className="flex items-center gap-3 px-2.5 py-3">
                          <span className="w-[34px] shrink-0 font-principal text-[26px] font-bold leading-none text-transparent [-webkit-text-stroke:1.2px_#b9b6ad]">{dosDigitos(mes.numero)}</span>
                          <span className="min-w-0 flex-1">
                            <b className="block truncate font-principal text-base font-bold uppercase leading-tight text-[#8a877f]">{nombreCorto(mes)}</b>
                            <small className="text-xs text-[#5d5a52]">
                              {mes.estado === 'BLOQUEADO' ? `Se desbloquea cuando termines el Mes ${mes.requiereNumero}`
                                : mes.estado === 'VENCIDO' && mes.fechaVencimiento ? `Venció el ${formatearFecha(mes.fechaVencimiento)}`
                                : `${mes.cantidadVideos} ${mes.cantidadVideos === 1 ? 'video' : 'videos'} · ya lo podés sumar`}
                            </small>
                          </span>
                          <Lock size={16} className="shrink-0 text-[#5d5a52]" aria-hidden="true" />
                        </div>
                        {mes.comprable && (
                          mes.pagoEnProceso ? (
                            <Link to={`/categorias/${clase.id}#meses`} className="mx-2.5 mb-2.5 ml-14 flex items-center justify-center rounded-xl bg-amber-100 px-3 py-2.5 font-principal text-sm font-bold uppercase text-[#161616] transition-colors hover:bg-amber-200">
                              Pago en proceso
                            </Link>
                          ) : enCarrito ? (
                            <Link to="/carrito" className="mx-2.5 mb-2.5 ml-14 flex items-center justify-center gap-2 rounded-xl bg-[#161616] px-3 py-2.5 font-principal text-sm font-bold uppercase text-white transition-colors hover:bg-[#d7f250] hover:text-[#161616]">
                              <Check size={16} /> En tu carrito
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => agregarAlCarrito(mes)}
                              disabled={cargandoMoneda || precio === null}
                              className="mx-2.5 mb-2.5 ml-14 flex w-[calc(100%-4.125rem)] items-center justify-center gap-2 rounded-xl bg-[#d7f250] px-3 py-2.5 font-principal text-sm font-bold uppercase text-[#161616] transition-colors hover:bg-[#161616] hover:text-white disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                            >
                              {cargandoMoneda ? 'Calculando precio…'
                                : precio === null ? 'No disponible en tu moneda'
                                : <><ShoppingCart size={16} /> {mes.estado === 'VENCIDO' ? 'Volver a comprar' : `Agregar Mes ${mes.numero}`} · {formatearPrecio(precio, moneda)}</>}
                            </button>
                          )
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </aside>

          {/* Sobre este video: en el celular se corta en 3 líneas, con "Ver más" */}
          <div className="border-t border-[#e3e1d9] pt-6.5 lg:col-start-1 lg:row-start-2">
            <h3 className="font-principal text-[22px] font-bold uppercase text-[#161616]">Sobre este video</h3>
            <p className={`mt-2 max-w-[70ch] leading-[1.7] text-[#5d5a52] ${descripcionAbierta ? '' : 'max-lg:line-clamp-3'}`}>
              {descripcion}
            </p>
            {descripcion.length > 140 && (
              <button type="button" onClick={() => setDescripcionAbierta((a) => !a)} className="mt-1 text-sm font-bold text-[#161616] underline underline-offset-4 decoration-[#d7f250] decoration-2 lg:hidden cursor-pointer">
                {descripcionAbierta ? 'Ver menos' : 'Ver más'}
              </button>
            )}
            {!!videoActivo && videosCompletados.has(videoActivo.id) && (
              <p className="mt-4 flex items-center gap-2 text-sm font-bold text-[#161616]">
                <span className="grid h-6.5 w-6.5 place-items-center rounded-full bg-[#d7f250]"><Check size={14} strokeWidth={3} /></span>
                Ya lo viste
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
