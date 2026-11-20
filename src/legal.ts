// Datos del proveedor y rutas que exige la normativa de defensa del consumidor (Disposición 954/2025).
export const CORREO_ATENCION = 'flexstudio89@gmail.com';
export const HORARIO_ATENCION = 'lunes a viernes de 9 a 17 h (días hábiles)';
export const RUTA_ARREPENTIMIENTO = '/boton-de-arrepentimiento';
export const RUTA_BAJA = '/baja-de-servicio';
export const RUTA_ATENCION = '/atencion-al-consumidor';

/**
 * Páginas sin la barra de arrepentimiento y baja arriba: solo se llega a ellas con la sesión
 * iniciada, así que nunca son el "primer acceso" que pide la norma. El footer sigue teniendo los dos
 * botones. Las páginas públicas (home, clases, carrito, login) la mantienen.
 */
const RUTAS_SIN_BARRA_CONSUMIDOR = ['/mis-clases', '/mi-perfil'];
export const muestraBarraConsumidor = (ruta: string) =>
  !RUTAS_SIN_BARRA_CONSUMIDOR.some((r) => ruta === r || ruta.startsWith(`${r}/`));
