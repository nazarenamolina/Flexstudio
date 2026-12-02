import { api } from './axios';
import { mensajeDeError } from './errores';

/** Foto de Instagram elegida para "En clase" (copiada a Cloudinary). */
export interface FotoInstagram {
  id: string;
  imagenUrl: string;
  /** Link a la publicación en Instagram. */
  enlace: string;
  texto: string | null;
  orden: number;
  /** Tamaño de la imagen; null en fotos viejas (se toman como cuadradas). */
  ancho: number | null;
  alto: number | null;
  /** Encuadre elegido a mano (0 a 100). Null = automático. */
  encuadreX: number | null;
  encuadreY: number | null;
  /** Acercamiento del encuadre a mano (1 = la foto justo cubre el lugar). */
  encuadreZoom: number | null;
}

/** Publicación reciente de la cuenta, para elegir en el admin. */
export interface PublicacionInstagram {
  id: string;
  tipo: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  /** Link temporal de Instagram: solo sirve para verla en el admin. */
  vistaPrevia: string | null;
  enlace: string;
  texto: string | null;
  fecha: string;
  elegida: boolean;
}

export interface EstadoInstagram {
  /** false = faltan las variables de la app de Meta en el servidor. */
  configurado: boolean;
  conectado: boolean;
  usuario: string | null;
  fechaConexion: string | null;
}

/** Mismo límite que el back. El home muestra las primeras 6. */
export const MAXIMO_FOTOS_INSTAGRAM = 12;
export const FOTOS_EN_EL_HOME = 6;

export const obtenerFotosInstagramRequest = async (): Promise<FotoInstagram[]> => {
  const respuesta = await api.get('/instagram/fotos');
  return respuesta.data;
};

export const obtenerEstadoInstagramRequest = async (): Promise<EstadoInstagram> => {
  try {
    const respuesta = await api.get('/instagram/estado');
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No se pudo ver la conexión con Instagram');
  }
};

export const obtenerUrlConexionRequest = async (): Promise<string> => {
  try {
    const respuesta = await api.get('/instagram/conectar');
    return respuesta.data.url;
  } catch (error) {
    throw mensajeDeError(error, 'No se pudo empezar la conexión');
  }
};

export const desconectarInstagramRequest = async (): Promise<{ mensaje: string }> => {
  try {
    const respuesta = await api.delete('/instagram/conexion');
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No se pudo desconectar');
  }
};

export const obtenerPublicacionesRequest = async (): Promise<PublicacionInstagram[]> => {
  try {
    const respuesta = await api.get('/instagram/publicaciones');
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No se pudieron traer las publicaciones');
  }
};

export const agregarFotoInstagramRequest = async (mediaId: string): Promise<FotoInstagram> => {
  try {
    const respuesta = await api.post('/instagram/fotos', { mediaId });
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No se pudo agregar la foto');
  }
};

export const ordenarFotosInstagramRequest = async (ids: string[]): Promise<FotoInstagram[]> => {
  try {
    const respuesta = await api.patch('/instagram/fotos/orden', { ids });
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No se pudieron reordenar las fotos');
  }
};

/** Sin x ni y (null) vuelve al encuadre automático. */
export const encuadrarFotoInstagramRequest = async (id: string, encuadre: { x: number | null; y: number | null; zoom?: number | null }): Promise<{ mensaje: string }> => {
  try {
    const respuesta = await api.patch(`/instagram/fotos/${id}/encuadre`, encuadre);
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No se pudo guardar el encuadre');
  }
};

export const quitarFotoInstagramRequest = async (id: string): Promise<{ mensaje: string }> => {
  try {
    const respuesta = await api.delete(`/instagram/fotos/${id}`);
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No se pudo quitar la foto');
  }
};
