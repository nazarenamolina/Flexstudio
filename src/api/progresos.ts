import { api } from './axios';
import { mensajeDeError } from './errores';

/** Foto del carrusel de progresos de la home (una imagen con el antes y el después). */
export interface FotoProgreso {
  id: string;
  imagenUrl: string;
  orden: number;
}

/** Mismo límite que el back. */
export const MAXIMO_FOTOS_PROGRESO = 20;

/** Medida recomendada: vertical 4:5, como las tarjetas del carrusel. */
export const MEDIDA_PROGRESO = { ancho: 1080, alto: 1350 } as const;

export const obtenerProgresosRequest = async (): Promise<FotoProgreso[]> => {
  const respuesta = await api.get('/hero/progresos');
  return respuesta.data;
};

export const crearProgresoRequest = async (datos: FormData): Promise<FotoProgreso> => {
  try {
    const respuesta = await api.post('/hero/progresos', datos, { headers: { 'Content-Type': 'multipart/form-data' } });
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'Error al agregar la foto');
  }
};

export const ordenarProgresosRequest = async (ids: string[]): Promise<FotoProgreso[]> => {
  try {
    const respuesta = await api.patch('/hero/progresos/orden', { ids });
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'Error al reordenar las fotos');
  }
};

export const eliminarProgresoRequest = async (id: string): Promise<{ mensaje: string }> => {
  try {
    const respuesta = await api.delete(`/hero/progresos/${id}`);
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'Error al eliminar la foto');
  }
};
