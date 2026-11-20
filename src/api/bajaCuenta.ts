import { api } from './axios';
import { mensajeDeError } from './errores';

/** Días entre el pedido de baja y el borrado de la cuenta (DIAS_HASTA_BORRAR_CUENTA en el back). */
export const DIAS_HASTA_BORRAR_CUENTA = 7;

export interface EstadoBaja {
  /** Día en que se borra la cuenta; null si no hay baja pendiente. */
  bajaProgramadaPara: string | null;
}

export const programarBajaRequest = async (contrasena: string): Promise<EstadoBaja> => {
  try {
    const respuesta = await api.post('/usuarios/me/baja', { contrasena });
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No pudimos programar la baja. Intentá de nuevo.');
  }
};

export const desestimarBajaRequest = async (): Promise<EstadoBaja> => {
  try {
    const respuesta = await api.delete('/usuarios/me/baja');
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No pudimos desestimar la baja. Intentá de nuevo.');
  }
};

/** Enlaces del correo de baja (sin sesión). */
export const accionBajaConTokenRequest = async (accion: 'confirmar' | 'desestimar', token: string): Promise<EstadoBaja> => {
  try {
    const respuesta = await api.post(`/cuenta/baja/${accion}`, { token });
    return respuesta.data;
  } catch (error) {
    throw mensajeDeError(error, 'No pudimos completar el pedido. Intentá de nuevo.');
  }
};

export const formatearFechaBaja = (fecha: string) =>
  new Date(fecha).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' });
