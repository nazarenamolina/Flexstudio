import { api } from './axios';
import { mensajeDeError } from './errores';

/** Foto de la galería "Momentos" de la página Sobre mí. */
export interface FotoMomento {
  id: string;
  imagenUrl: string;
  texto: string | null;
  /** Sin el #, en minúsculas: "competencias". */
  seccion: string;
  orden: number;
}

/** Foto del carrusel de la biografía. */
export interface FotoBiografia {
  id: string;
  imagenUrl: string;
  orden: number;
}

/** Íconos para los datos de la biografía (mismo listado que el back). */
export const ICONOS_SOBRE_MI = ['graduacion', 'persona', 'reloj', 'ubicacion', 'medalla', 'corazon', 'estrella', 'video', 'casa', 'usuarios'] as const;
export type IconoSobreMi = (typeof ICONOS_SOBRE_MI)[number];

/** Todos los textos de la página Sobre mí. Los edita Cande desde el panel. */
export interface TextosSobreMi {
  titulo: string;
  tituloCursiva: string;
  firma: string;
  titular: string;
  /** Parte del titular que va resaltada en lima; vacío = nada. */
  resaltado: string;
  parrafos: string[];
  datos: { icono: IconoSobreMi; texto: string }[];
  entrenoA: string;
  disciplinas: string[];
  boton1: string;
  boton2: string;
  momentosTitulo: string;
  momentosCursiva: string;
  momentosTexto: string;
  cierre: string;
  cierreCursiva: string;
  cierreBoton: string;
  /** Descripción para Google. */
  descripcion: string;
}

/** Mismos límites que el back. */
export const LIMITES_TEXTOS = {
  titulo: 30, tituloCursiva: 40, firma: 20, titular: 120, resaltado: 60, parrafo: 600, dato: 50,
  entrenoA: 30, disciplina: 24, boton: 24, momentosTitulo: 30, momentosCursiva: 40, momentosTexto: 200,
  cierre: 60, cierreCursiva: 30, descripcion: 160,
} as const;
export const MAXIMO_PARRAFOS = 4;
export const MAXIMO_DATOS = 6;
export const MAXIMO_DISCIPLINAS = 12;

/** Parte el titular en antes / resaltado / después (sin distinguir mayúsculas). Sin coincidencia, no resalta nada. */
export const partirResaltado = (titular: string, resaltado: string) => {
  const i = resaltado.trim() ? titular.toLowerCase().indexOf(resaltado.trim().toLowerCase()) : -1;
  if (i < 0) return { antes: titular, resaltado: '', despues: '' };
  const fin = i + resaltado.trim().length;
  return { antes: titular.slice(0, i), resaltado: titular.slice(i, fin), despues: titular.slice(fin) };
};

export interface SobreMi {
  textos: TextosSobreMi;
  /** Vacío = se usa la foto de siempre. */
  fotosBiografia: FotoBiografia[];
  momentos: FotoMomento[];
}

/** Foto de la biografía cuando Cande todavía no cargó ninguna. */
export const FOTO_BIOGRAFIA_POR_DEFECTO = 'https://res.cloudinary.com/dmp7mcwie/image/upload/v1791730474/bio-cande_fjzalb.webp';
/** Mismos límites que el back. */
export const MAXIMO_MOMENTOS = 60;
export const MAXIMO_FOTOS_BIOGRAFIA = 10;
/** Secciones sugeridas en el admin; Cande puede escribir otras. */
export const SECCIONES_SUGERIDAS = ['clases', 'competencias', 'entrenando', 'backstage'];

/** "#Detrás de escena" -> "detrás_de_escena" (igual que el back). */
export const normalizarSeccion = (texto: string) => texto.trim().replace(/^#+/, '').replace(/\s+/g, '_').toLowerCase();
export const SECCION_VALIDA = /^[a-z0-9áéíóúüñ_]{2,40}$/;

export const obtenerSobreMiRequest = async (): Promise<SobreMi> => {
  const respuesta = await api.get('/sobre-mi');
  return respuesta.data;
};

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

export const agregarFotoBiografiaRequest = async (datos: FormData): Promise<FotoBiografia> => {
  try {
    const respuesta = await api.post('/sobre-mi/fotos', datos, multipart);
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'Error al agregar la foto');
  }
};

export const ordenarFotosBiografiaRequest = async (ids: string[]): Promise<SobreMi> => {
  try {
    const respuesta = await api.patch('/sobre-mi/fotos/orden', { ids });
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'Error al reordenar las fotos');
  }
};

export const eliminarFotoBiografiaRequest = async (id: string): Promise<{ mensaje: string }> => {
  try {
    const respuesta = await api.delete(`/sobre-mi/fotos/${id}`);
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'Error al eliminar la foto');
  }
};

export const crearMomentoRequest = async (datos: FormData): Promise<FotoMomento> => {
  try {
    const respuesta = await api.post('/sobre-mi/momentos', datos, multipart);
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'Error al agregar la foto');
  }
};

export const actualizarMomentoRequest = async (id: string, datos: { seccion?: string; texto?: string }): Promise<FotoMomento> => {
  try {
    const respuesta = await api.patch(`/sobre-mi/momentos/${id}`, datos);
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'Error al guardar la foto');
  }
};

export const ordenarMomentosRequest = async (ids: string[]): Promise<SobreMi> => {
  try {
    const respuesta = await api.patch('/sobre-mi/momentos/orden', { ids });
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'Error al reordenar las fotos');
  }
};

export const eliminarMomentoRequest = async (id: string): Promise<{ mensaje: string }> => {
  try {
    const respuesta = await api.delete(`/sobre-mi/momentos/${id}`);
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'Error al eliminar la foto');
  }
};

/** Guarda todos los textos juntos y devuelve cómo quedaron (recortados por el back). */
export const guardarTextosSobreMiRequest = async (textos: TextosSobreMi): Promise<TextosSobreMi> => {
  try {
    const respuesta = await api.put('/sobre-mi/textos', textos);
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No se pudieron guardar los textos');
  }
};
