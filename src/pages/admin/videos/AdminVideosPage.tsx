import { useState } from 'react';
import { Search, Loader2, LayoutGrid, List, PlaySquare, Plus, Video, ChevronRight, ImageOff, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ConfirmarEliminarModal } from '../../../components/ConfirmarEliminarModal';
import { useAdminVideos, type EstadoFiltro, type Resumen } from '../../../hooks/useAdminVideos';
import { VideoCard } from '../../../components/VideoCard';
import { ErrorCargaAdmin } from '../../../components/ErrorCargaAdmin';
import { tituloVisible } from '../../../titulos';
import { nombreModuloAdmin } from '../../../modulos';
import { optimizarCloudinary } from '../../../imagenes';
import type { Video as VideoLista } from '../../../api/videos';

type Vista = 'grid' | 'list';
// La vista elegida (galería o lista) se recuerda en este navegador.
const CLAVE_VISTA = 'flex-admin-vista-videos';
const vistaGuardada = (): Vista => {
  try {
    return localStorage.getItem(CLAVE_VISTA) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
};

const ESTADOS: { valor: EstadoFiltro | ''; texto: string }[] = [
  { valor: '', texto: 'Todos' },
  { valor: 'LISTO', texto: 'Listos' },
  { valor: 'PROCESANDO', texto: 'Procesando' },
  { valor: 'ERROR', texto: 'Con error' },
];

// Menos de un minuto se muestra en segundos: "20 s" en vez de "0 min".
const duracionTotal = (segundos: number) => {
  if (segundos <= 0) return null;
  if (segundos < 60) return `${Math.round(segundos)} s`;
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return `${minutos} min`;
  return `${Math.floor(minutos / 60)} h ${minutos % 60} min`;
};

const textoResumen = (r: Resumen) => [
  `${r.videos} ${r.videos === 1 ? 'video' : 'videos'}`,
  duracionTotal(r.duracion),
].filter(Boolean).join(' · ');

const AvisosEstado = ({ resumen }: { resumen: Resumen }) => (
  <>
    {resumen.procesando > 0 && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">{resumen.procesando} procesando</span>}
    {resumen.conError > 0 && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-400">{resumen.conError} con error</span>}
  </>
);

/**
 * Librería de videos por niveles: primero las categorías en tarjetas; adentro, los meses como
 * pestañas y los videos del mes elegido. Buscar o filtrar por estado muestra resultados de todas.
 */
export const AdminVideosPage = () => {
  const {
    navigate, cargando, errorVideos, reintentarVideos, buscandoVideos, categorias, busqueda, setBusqueda,
    idCategoria, idModulo, estado, cambiarFiltro, mesesDeCategoria, resumenDeCategoria, resumenDeMes, cantidadPorEstado, totalVideos,
    videosFiltrados, grupos, modalAbierto, setModalAbierto, videoAEliminar, estaEliminando, abrirModalEliminacion, ejecutarEliminacion,
  } = useAdminVideos();
  const [viewMode, setVista] = useState<Vista>(vistaGuardada);
  const setViewMode = (vista: Vista) => {
    setVista(vista);
    try {
      localStorage.setItem(CLAVE_VISTA, vista);
    } catch {
      // Sin almacenamiento (modo privado): la vista vale solo para esta visita.
    }
  };

  const buscando = !!(busqueda.trim() || estado);
  const categoria = categorias.find((c) => c.id === idCategoria);
  const meses = [...mesesDeCategoria].sort((a, b) => a.numero - b.numero);
  // Sin mes elegido, se abre el primero que tenga videos (o el primero).
  const mesActual = meses.find((m) => m.id === idModulo) ?? meses.find((m) => resumenDeMes(m.id).videos > 0) ?? meses[0];
  const videosDelMes = mesActual
    ? videosFiltrados.filter((v) => v.idModulo === mesActual.id).sort((a, b) => a.orden - b.orden)
    : [];

  const grillaVideos = (lista: VideoLista[]) => (
    <div className={`grid ${viewMode === 'grid' ? 'gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'gap-3 grid-cols-1'}`}>
      {lista.map((video) => (
        <VideoCard
          key={video.id}
          video={video}
          viewMode={viewMode}
          onEdit={(id) => navigate(`/admin/videos/editar/${id}`)}
          onDelete={abrirModalEliminacion}
        />
      ))}
    </div>
  );

  const slideVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  };

  // Clave de la animación: cambia al pasar de nivel, de mes o de vista.
  const nivel = buscando ? 'resultados' : categoria ? `categoria-${categoria.id}-${mesActual?.id ?? ''}` : 'categorias';

  return (
    <div className="max-w-7xl mx-auto pb-8 overflow-hidden font-sans relative">
      {/* CABECERA */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-6">
        <h1 className="text-3xl md:text-5xl font-black text-white flex items-center gap-3 tracking-tighter font-principal">
          <PlaySquare className="text-[#d7f250] w-8 h-8 md:w-12 md:h-12 shrink-0" />
          <span className="leading-none mt-1">Librería de videos</span>
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/videos/nuevo')}
            className="flex items-center gap-2 bg-[#d7f250] hover:bg-[#c4dd46] text-[#131313] text-xs font-black uppercase tracking-widest px-4 py-3 rounded-full transition-colors cursor-pointer"
          >
            <Plus size={16} /> Nuevo video
          </button>

          <div className="flex bg-zinc-900/80 p-1 rounded-full border border-white/5 shadow-2xl">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`p-2 px-4 rounded-full transition-all duration-300 flex items-center gap-2 ${viewMode === 'grid' ? 'bg-[#d7f250] text-[#131313] shadow-lg scale-95' : 'text-gray-500 hover:text-white'}`}
            >
              <LayoutGrid size={16} />
              <span className="text-[10px] font-bold uppercase tracking-widest hidden sm:inline">Galeria</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`p-2 px-4 rounded-full transition-all duration-300 flex items-center gap-2 ${viewMode === 'list' ? 'bg-[#d7f250] text-[#131313] shadow-lg scale-95' : 'text-gray-500 hover:text-white'}`}
            >
              <List size={16} />
              <span className="text-[10px] font-bold uppercase tracking-widest hidden sm:inline">Lista</span>
            </button>
          </div>
        </div>
      </div>

      {/* BUSCADOR Y ESTADO: buscan en todas las categorías */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar videos por título en todas las categorías"
            placeholder="Buscar en todas las categorías..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full bg-[#131313] border border-white/10 hover:border-white/20 focus:border-[#d7f250] rounded-full pl-11 pr-4 py-2.5 text-white text-sm outline-none transition-colors"
          />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por estado">
          {ESTADOS.map(({ valor, texto }) => (
            <button
              key={texto}
              type="button"
              aria-pressed={estado === valor}
              onClick={() => cambiarFiltro('estado', valor)}
              className={`rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                estado === valor ? 'bg-[#d7f250] text-[#131313]' : 'bg-[#131313] border border-white/10 text-gray-400 hover:text-white'
              }`}
            >
              {texto}{valor && cantidadPorEstado[valor] > 0 ? ` (${cantidadPorEstado[valor]})` : ''}
            </button>
          ))}
        </div>
        <span className="text-xs text-gray-500 sm:ml-auto">{totalVideos} {totalVideos === 1 ? 'video en total' : 'videos en total'}</span>
      </div>

      {cargando ? (
        <div className="w-full py-20 flex flex-col items-center justify-center text-[#d7f250]">
          <Loader2 className="w-10 h-10 animate-spin mb-4" />
          <p className="font-bold tracking-widest uppercase text-sm animate-pulse">Cargando librería de videos...</p>
        </div>
      ) : errorVideos ? (
        <ErrorCargaAdmin que="los videos" onReintentar={() => reintentarVideos()} reintentando={buscandoVideos} />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${nivel}-${viewMode}`}
            variants={slideVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: 0.2, ease: "easeInOut" }}
          >
            {buscando ? (
              /* RESULTADOS: de todas las categorías, con su categoría y mes */
              grupos.length === 0 ? (
                <p className="rounded-2xl border border-white/5 bg-zinc-900/60 p-8 text-center text-gray-400">Ningún video coincide con la búsqueda o el estado elegido.</p>
              ) : (
                <div className="flex flex-col gap-6">
                  <p className="text-xs text-gray-500">{videosFiltrados.length} {videosFiltrados.length === 1 ? 'resultado' : 'resultados'}</p>
                  {grupos.map((grupo) => (
                    <section key={grupo.clave} aria-label={`${grupo.categoria}, ${grupo.mes}`}>
                      <h2 className="mb-3 text-sm font-bold text-white">
                        {grupo.categoria} <span className="text-gray-500">·</span> <span className="text-[#d7f250]">{grupo.mes}</span>
                      </h2>
                      {grillaVideos(grupo.videos)}
                    </section>
                  ))}
                </div>
              )
            ) : !categoria ? (
              /* NIVEL 1: categorías */
              categorias.length === 0 ? (
                <p className="rounded-2xl border border-white/5 bg-zinc-900/60 p-8 text-center text-gray-400">Todavía no hay categorías. Creá una para empezar a subir videos.</p>
              ) : (
                <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {categorias.map((cat) => {
                    const resumen = resumenDeCategoria(cat.id);
                    const imagen = cat.imagenTarjeta || cat.imagenHero;
                    const cantidadMeses = cat.modulos?.length ?? 0;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => cambiarFiltro('categoria', cat.id)}
                        className="group relative h-[190px] overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] text-left transition-all hover:border-[#d7f250]/40 hover:shadow-[0_0_20px_rgba(215,242,80,0.08)] cursor-pointer"
                      >
                        {imagen ? (
                          <>
                            <div className="absolute inset-0 bg-cover bg-center opacity-50 transition-transform duration-700 group-hover:scale-110" style={{ backgroundImage: `url(${optimizarCloudinary(imagen, 600)})` }} />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f0f] via-[#0f0f0f]/70 to-transparent" />
                          </>
                        ) : (
                          <ImageOff size={22} className="absolute right-4 top-4 text-white/10" aria-hidden="true" />
                        )}
                        <div className="relative z-10 flex h-full flex-col justify-end gap-1 p-5">
                          <div className="flex flex-wrap gap-1.5 mb-auto">
                            <AvisosEstado resumen={resumen} />
                            {resumen.videos === 0 && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-gray-300">Sin videos</span>}
                          </div>
                          <h2 className="font-principal text-xl uppercase leading-tight text-white line-clamp-2 group-hover:text-[#d7f250] transition-colors">{tituloVisible(cat.titulo)}</h2>
                          <p className="flex items-center gap-1 text-xs text-white/50">
                            {cantidadMeses} {cantidadMeses === 1 ? 'módulo' : 'módulos'} · {textoResumen(resumen)}
                            <ChevronRight size={14} className="ml-auto text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:text-[#d7f250]" aria-hidden="true" />
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )
            ) : (
              /* NIVEL 2: una categoría, sus meses como pestañas y los videos del mes */
              <div className="flex flex-col gap-5">
                <nav aria-label="Ubicación" className="flex flex-wrap items-center gap-2 text-sm">
                  <button type="button" onClick={() => cambiarFiltro('categoria', '')} className="font-bold text-gray-400 hover:text-white transition-colors cursor-pointer">Librería</button>
                  <ChevronRight size={14} className="text-gray-600" aria-hidden="true" />
                  <span className="font-principal text-2xl uppercase text-white">{tituloVisible(categoria.titulo)}</span>
                  <span className="text-xs text-gray-500">{textoResumen(resumenDeCategoria(categoria.id))}</span>
                </nav>

                {meses.length === 0 ? (
                  <p className="rounded-2xl border border-white/5 bg-zinc-900/60 p-8 text-center text-gray-400">Esta categoría todavía no tiene meses. Agregalos desde la edición de la categoría.</p>
                ) : (
                  <>
                    <div role="tablist" aria-label="Módulos" className="flex gap-1 overflow-x-auto scrollbar-hide border-b border-neutral-800">
                      {meses.map((mes) => {
                        const resumen = resumenDeMes(mes.id);
                        const activo = mes.id === mesActual?.id;
                        return (
                          <button
                            key={mes.id}
                            type="button"
                            role="tab"
                            aria-selected={activo}
                            title={nombreModuloAdmin(mes)}
                            onClick={() => cambiarFiltro('mes', mes.id)}
                            className={`flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-bold border-b-2 -mb-px transition-colors cursor-pointer ${
                              activo ? 'border-[#d7f250] text-[#d7f250]' : 'border-transparent text-gray-400 hover:text-white'
                            }`}
                          >
                            Módulo {mes.numero}
                            <span className={`rounded-full px-1.5 text-[10px] ${activo ? 'bg-[#d7f250]/20' : 'bg-white/10'}`}>{resumen.videos}</span>
                            {resumen.conError > 0 && <AlertTriangle size={13} className="text-red-400" aria-label="Tiene videos con error" />}
                          </button>
                        );
                      })}
                    </div>

                    {mesActual && (
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h2 className="font-bold text-white">{nombreModuloAdmin(mesActual)}</h2>
                        <span className="text-xs text-gray-500">{textoResumen(resumenDeMes(mesActual.id))}</span>
                        <AvisosEstado resumen={resumenDeMes(mesActual.id)} />
                      </div>
                    )}

                    {videosDelMes.length === 0 ? (
                      <div className="flex flex-col items-center justify-center text-center border-2 border-dashed border-white/10 rounded-[24px] bg-[#131313]/50 p-10">
                        <Video className="w-8 h-8 text-gray-500 mb-3" />
                        <p className="text-white font-bold mb-1">Este módulo todavía no tiene videos</p>
                        <p className="text-gray-500 text-sm mb-5">Un módulo sin videos listos no se vende.</p>
                        <button
                          type="button"
                          onClick={() => navigate('/admin/videos/nuevo')}
                          className="bg-[#d7f250] text-[#131313] px-5 py-2.5 rounded-full font-bold flex items-center gap-2 uppercase tracking-widest text-xs cursor-pointer hover:bg-white"
                        >
                          <Plus size={16} /> Subir un video
                        </button>
                      </div>
                    ) : (
                      grillaVideos(videosDelMes)
                    )}
                  </>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      <ConfirmarEliminarModal
        isOpen={modalAbierto}
        onClose={() => !estaEliminando && setModalAbierto(false)}
        onConfirm={ejecutarEliminacion}
        tituloItem={videoAEliminar?.titulo || ''}
        estaEliminando={estaEliminando}
      />
    </div>
  );
};
