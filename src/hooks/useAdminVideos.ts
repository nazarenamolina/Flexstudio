import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';
import { obtenerTodosLosVideosRequest, eliminarVideoRequest, type Video } from '../api/videos';
import { mensajeDeError } from '../api/errores';
import { useCategoriasPublicas } from './useCategoriasPublicas';
import { API_URL } from '../config';
import { nombreModuloAdmin } from '../modulos';
import { tituloVisible } from '../titulos';

const SOCKET_URL = API_URL;

/** Clave de la lista de videos del admin: la usan también el alta y la edición para refrescarla. */
export const CLAVE_VIDEOS_ADMIN = ['videos-admin'] as const;

export type EstadoFiltro = 'LISTO' | 'PROCESANDO' | 'ERROR';

/** Estado que ve el admin: un video sin playbackId todavía se está procesando (o subiendo). */
export const estadoDeVideo = (video: Video): EstadoFiltro => {
  if (video.estado === 'ERROR') return 'ERROR';
  return video.estado === 'PROCESANDO' || !video.playbackId ? 'PROCESANDO' : 'LISTO';
};

/** Cantidades de un conjunto de videos (una categoría o un mes). */
export interface Resumen {
  videos: number;
  procesando: number;
  conError: number;
  /** Segundos. */
  duracion: number;
}

const resumenVacio = (): Resumen => ({ videos: 0, procesando: 0, conError: 0, duracion: 0 });

export interface GrupoVideos {
  clave: string;
  idCategoria: string;
  categoria: string;
  mes: string;
  videos: Video[];
  /** Segundos de los videos del grupo. */
  duracion: number;
  procesando: number;
  conError: number;
}

export const useAdminVideos = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Estados locales para la UI
  const [busqueda, setBusqueda] = useState('');
  // Los filtros van en la URL: al volver de editar un video, la librería queda filtrada igual.
  const [params, setParams] = useSearchParams();
  const idCategoria = params.get('categoria') ?? '';
  const idModulo = params.get('mes') ?? '';
  const estadoParam = params.get('estado');
  const estado: EstadoFiltro | '' = estadoParam === 'LISTO' || estadoParam === 'PROCESANDO' || estadoParam === 'ERROR' ? estadoParam : '';
  const cambiarFiltro = (clave: 'categoria' | 'mes' | 'estado', valor: string) => setParams((p) => {
    if (valor) p.set(clave, valor); else p.delete(clave);
    // Otra categoría tiene otros meses.
    if (clave === 'categoria') p.delete('mes');
    return p;
  }, { replace: true });
  const [modalAbierto, setModalAbierto] = useState(false);
  const [videoAEliminar, setVideoAEliminar] = useState<{ id: string, titulo: string } | null>(null);

  const { data: videos = [], isLoading: cargandoVideos, isLoadingError: errorVideos, refetch: reintentarVideos, isFetching: buscandoVideos } = useQuery<Video[]>({
    queryKey: CLAVE_VIDEOS_ADMIN,
    queryFn: obtenerTodosLosVideosRequest,
  });
  const { data: categorias = [], isLoading: cargandoCategorias } = useCategoriasPublicas();

  const cargando = cargandoVideos || cargandoCategorias;

  // Mux avisa por el back cuando termina (o falla) el procesamiento de un video.
  useEffect(() => {
    // withCredentials: manda la cookie de sesión; el back solo acepta administradores.
    const socket = io(SOCKET_URL, { withCredentials: true });

    socket.on('videoActualizado', (videoActualizado: Video) => {
      const lista = queryClient.getQueryData<Video[]>(CLAVE_VIDEOS_ADMIN);
      if (lista?.some((v) => v.id === videoActualizado.id)) {
        queryClient.setQueryData<Video[]>(CLAVE_VIDEOS_ADMIN, (anteriores = []) =>
          anteriores.map((v) => (v.id === videoActualizado.id ? { ...v, ...videoActualizado } : v)),
        );
      } else {
        // Video que esta pantalla todavía no tenía (subido desde otra pestaña): se pide la lista.
        queryClient.invalidateQueries({ queryKey: CLAVE_VIDEOS_ADMIN });
      }
      // Cantidad de videos y duración de cada clase (tarjetas de la home).
      queryClient.invalidateQueries({ queryKey: ['categorias'] });

      if (videoActualizado.estado === 'ERROR') {
        toast.error(`Mux no pudo procesar el video "${videoActualizado.titulo}". Borralo y volvé a subirlo.`, { duration: 8000 });
      } else if (videoActualizado.estado === 'LISTO') {
        toast.success(`¡El video "${videoActualizado.titulo}" ya está listo!`);
      }
    });

    socket.on('reemplazoFallido', (video: { id: string; titulo: string }) => {
      toast.error(`Mux no pudo procesar el archivo nuevo de "${video.titulo}". El video sigue con el archivo anterior.`, { duration: 8000 });
    });

    return () => { socket.disconnect(); };
  }, [queryClient]);

  // Eliminar con actualización optimista: desaparece al instante y vuelve si el back falla.
  const eliminarMutation = useMutation({
    mutationFn: eliminarVideoRequest,
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: CLAVE_VIDEOS_ADMIN });
      const previousVideos = queryClient.getQueryData<Video[]>(CLAVE_VIDEOS_ADMIN);
      queryClient.setQueryData<Video[]>(CLAVE_VIDEOS_ADMIN, (old = []) => old.filter((v) => v.id !== id));
      return { previousVideos };
    },
    onSuccess: () => {
      toast.success('Video eliminado permanentemente');
    },
    onError: (error, _id, context) => {
      queryClient.setQueryData(CLAVE_VIDEOS_ADMIN, context?.previousVideos);
      toast.error(mensajeDeError(error, 'No se pudo eliminar el video.'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: CLAVE_VIDEOS_ADMIN });
      queryClient.invalidateQueries({ queryKey: ['categorias'] });
      setTimeout(() => setVideoAEliminar(null), 300);
    },
  });

  const abrirModalEliminacion = (id: string, titulo: string) => {
    setVideoAEliminar({ id, titulo });
    setModalAbierto(true);
  };

  const ejecutarEliminacion = () => {
    if (!videoAEliminar) return;
    setModalAbierto(false); // Cerramos el modal instantáneamente
    eliminarMutation.mutate(videoAEliminar.id);
  };

  const videosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return videos.filter((video) =>
      (!texto || video.titulo.toLowerCase().includes(texto))
      && (!idCategoria || video.idCategoria === idCategoria)
      && (!idModulo || video.idModulo === idModulo)
      && (!estado || estadoDeVideo(video) === estado));
  }, [videos, busqueda, idCategoria, idModulo, estado]);

  // Ordenados como se ven en la clase: categoría (orden del catálogo), mes y número de orden,
  // agrupados por categoría y mes.
  const grupos = useMemo<GrupoVideos[]>(() => {
    const posicion = new Map(categorias.map((c, i) => [c.id, i]));
    const ordenados = [...videosFiltrados].sort((a, b) =>
      (posicion.get(a.idCategoria) ?? 999) - (posicion.get(b.idCategoria) ?? 999)
      || (a.modulo?.numero ?? 999) - (b.modulo?.numero ?? 999)
      || a.orden - b.orden);
    const porClave = new Map<string, GrupoVideos>();
    for (const video of ordenados) {
      const clave = `${video.idCategoria}-${video.idModulo}`;
      let grupo = porClave.get(clave);
      if (!grupo) {
        grupo = {
          clave,
          idCategoria: video.idCategoria,
          categoria: video.categoria ? tituloVisible(video.categoria.titulo) : 'Sin categoría',
          mes: video.modulo ? nombreModuloAdmin(video.modulo) : 'Sin módulo',
          videos: [],
          duracion: 0,
          procesando: 0,
          conError: 0,
        };
        porClave.set(clave, grupo);
      }
      grupo.videos.push(video);
      grupo.duracion += video.duracion ?? 0;
      const estadoVideo = estadoDeVideo(video);
      if (estadoVideo === 'PROCESANDO') grupo.procesando += 1;
      if (estadoVideo === 'ERROR') grupo.conError += 1;
    }
    return [...porClave.values()];
  }, [videosFiltrados, categorias]);

  // Para las tarjetas de categoría y las pestañas de meses: sobre todos los videos, sin filtros.
  const { porCategoria, porModulo } = useMemo(() => {
    const porCategoria = new Map<string, Resumen>();
    const porModulo = new Map<string, Resumen>();
    for (const video of videos) {
      const estadoVideo = estadoDeVideo(video);
      for (const [mapa, clave] of [[porCategoria, video.idCategoria], [porModulo, video.idModulo]] as const) {
        const r = mapa.get(clave) ?? resumenVacio();
        r.videos += 1;
        r.duracion += video.duracion ?? 0;
        if (estadoVideo === 'PROCESANDO') r.procesando += 1;
        if (estadoVideo === 'ERROR') r.conError += 1;
        mapa.set(clave, r);
      }
    }
    return { porCategoria, porModulo };
  }, [videos]);
  const resumenDe = (mapa: Map<string, Resumen>, clave: string) => mapa.get(clave) ?? resumenVacio();

  const mesesDeCategoria = categorias.find((c) => c.id === idCategoria)?.modulos ?? [];
  const cantidadPorEstado = useMemo(() => {
    const cuenta: Record<EstadoFiltro, number> = { LISTO: 0, PROCESANDO: 0, ERROR: 0 };
    for (const video of videos) cuenta[estadoDeVideo(video)] += 1;
    return cuenta;
  }, [videos]);

  return {
    navigate,
    cargando,
    errorVideos,
    reintentarVideos,
    buscandoVideos,
    categorias,
    busqueda,
    setBusqueda,
    idCategoria,
    idModulo,
    estado,
    cambiarFiltro,
    mesesDeCategoria,
    resumenDeCategoria: (id: string) => resumenDe(porCategoria, id),
    resumenDeMes: (id: string) => resumenDe(porModulo, id),
    cantidadPorEstado,
    totalVideos: videos.length,
    videosFiltrados,
    grupos,
    modalAbierto,
    setModalAbierto,
    videoAEliminar,
    estaEliminando: eliminarMutation.isPending,
    abrirModalEliminacion,
    ejecutarEliminacion
  };
};
