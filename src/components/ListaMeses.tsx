import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Check, ChevronDown, Lock, PlayCircle, ShoppingCart } from 'lucide-react';
import { useMoneda } from '../hooks/useMoneda';
import { formatearPrecio, precioEn } from '../precios';
import { formatearFecha, MESES_ACCESO, type ModuloConEstado } from '../modulos';
import { PagoEnProceso } from './PagoEnProceso';

interface Props {
  idCategoria: string;
  modulos: ModuloConEstado[];
  idEnCarrito?: string;
  onAgregar: (modulo: ModuloConEstado) => void;
}

/** Cuántos meses se ven antes de "Ver todos": 3 en el celular, 6 en pantallas grandes. */
const VISIBLES_CELULAR = 3;
const VISIBLES_ESCRITORIO = 6;

const claseBoton = 'inline-flex w-full items-center justify-center gap-2 rounded-[14px] px-4 py-3 font-principal text-[15px] font-bold uppercase tracking-wide transition-colors cursor-pointer';

/** "45m" → "45 min" y "1h 05m" → "1h 05 min" (la duración viene así del back). */
const duracionLegible = (duracion: string) => duracion.replace(/(\d+)m$/, '$1 min');

/** Los meses de una categoría en tarjetas, con el estado y la acción que corresponde a cada uno. */
export const ListaMeses = ({ idCategoria, modulos, idEnCarrito, onAgregar }: Props) => {
  const { moneda, cargandoMoneda } = useMoneda();
  const [abierta, setAbierta] = useState(false);
  const hayOcultos = modulos.length > VISIBLES_CELULAR;

  return (
    <>
      <ol className="mt-9 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        {modulos.map((modulo, indice) => {
          const precio = precioEn(modulo, moneda);
          const enCarrito = idEnCarrito === modulo.id;
          const bloqueado = modulo.estado === 'BLOQUEADO' || modulo.estado === 'NO_DISPONIBLE';
          const oculto = abierta ? ''
            : indice >= VISIBLES_ESCRITORIO ? 'hidden'
            : indice >= VISIBLES_CELULAR ? 'max-md:hidden'
            : '';

          return (
            <li
              key={modulo.id}
              className={`${oculto} flex flex-col rounded-[22px] border p-5.5 ${bloqueado ? 'border-dashed border-[#e3e1d9]' : 'border-[#e3e1d9] bg-white'}`}
            >
              <div className="flex items-baseline gap-3">
                <span className={`font-principal text-[44px] font-bold leading-none ${bloqueado ? 'text-transparent [-webkit-text-stroke:1.5px_#b9b6ad]' : 'text-[#161616]'}`}>
                  {String(modulo.numero).padStart(2, '0')}
                </span>
                <small className="text-[11px] font-bold tracking-[0.14em] text-[#5d5a52]">ENTRENAMIENTO</small>
              </div>
              <h3 className={`mt-2.5 font-principal text-[22px] font-bold uppercase leading-[1.05] ${bloqueado ? 'text-[#8a877f]' : 'text-[#161616]'}`}>
                {modulo.titulo?.trim() || `Entrenamiento ${modulo.numero}`}
              </h3>
              {modulo.descripcion && <p className="mt-1.5 text-sm leading-relaxed text-[#5d5a52]">{modulo.descripcion}</p>}
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs font-bold uppercase tracking-[0.04em] text-[#5d5a52]">
                {modulo.cantidadVideos} {modulo.cantidadVideos === 1 ? 'video' : 'videos'} · {duracionLegible(modulo.duracionTotalFormateada)}
                {modulo.terminado && <span className="inline-flex items-center gap-1 text-[#161616]"><Check size={13} /> Terminado</span>}
              </p>

              <div className="mt-auto flex flex-col gap-1.5 pt-4.5">
                {modulo.estado === 'VIGENTE' && (
                  <>
                    <Link to={`/mis-clases/${idCategoria}`} className={`${claseBoton} bg-[#161616] text-white hover:bg-[#d7f250] hover:text-[#161616]`}>
                      <PlayCircle size={18} /> Ver videos
                    </Link>
                    {modulo.fechaVencimiento && (
                      <p className="text-center text-xs text-[#5d5a52]">Acceso hasta el {formatearFecha(modulo.fechaVencimiento)}</p>
                    )}
                  </>
                )}

                {modulo.comprable && modulo.pagoEnProceso && (
                  // Empezar de nuevo pasa por el carrito: ahí se elige pagar con un link nuevo.
                  <PagoEnProceso idModulo={modulo.id} idCategoria={idCategoria} pago={modulo.pagoEnProceso} onEmpezarDeNuevo={enCarrito ? undefined : () => onAgregar(modulo)} />
                )}

                {modulo.comprable && !modulo.pagoEnProceso && (
                  <>
                    {modulo.estado === 'VENCIDO' && modulo.fechaVencimiento && (
                      <p className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-[#5d5a52]">
                        <CalendarClock size={13} /> Venció el {formatearFecha(modulo.fechaVencimiento)}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => onAgregar(modulo)}
                      disabled={enCarrito || cargandoMoneda || precio === null}
                      className={`${claseBoton} bg-[#d7f250] text-[#161616] hover:bg-[#161616] hover:text-white disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500`}
                    >
                      {cargandoMoneda ? 'Calculando precio…'
                        : precio === null ? 'No disponible en tu moneda'
                        : enCarrito ? <><Check size={18} /> En tu carrito</>
                        : <><ShoppingCart size={18} /> {modulo.estado === 'VENCIDO' ? 'Volver a comprar' : 'Agregar'} · {formatearPrecio(precio, moneda)}</>}
                    </button>
                    <p className="text-center text-xs text-[#5d5a52]">Acceso por {MESES_ACCESO} meses</p>
                  </>
                )}

                {modulo.estado === 'VENCIDO' && !modulo.comprable && (
                  <p className="text-center text-xs font-semibold text-[#5d5a52]">Venció y ya no está a la venta</p>
                )}

                {modulo.estado === 'BLOQUEADO' && (
                  <p className="flex items-center gap-2 text-[13px] font-bold text-[#5d5a52]">
                    <Lock size={17} className="shrink-0" /> Lo podés sumar cuando termines el entrenamiento {modulo.requiereNumero}
                  </p>
                )}

                {modulo.estado === 'NO_DISPONIBLE' && (
                  <p className="text-[13px] font-bold text-[#5d5a52]">Próximamente</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {hayOcultos && (
        <button
          type="button"
          onClick={() => setAbierta((a) => !a)}
          aria-expanded={abierta}
          className={`mx-auto mt-5.5 flex items-center gap-2 rounded-[14px] border-2 border-[#161616] px-5 py-3 font-principal text-[15px] font-bold uppercase tracking-wide text-[#161616] transition-colors hover:bg-[#161616] hover:text-white cursor-pointer ${modulos.length <= VISIBLES_ESCRITORIO ? 'md:hidden' : ''}`}
        >
          {abierta ? 'Ver menos' : `Ver los ${modulos.length} entrenamientos`}
          <ChevronDown size={18} className={`transition-transform ${abierta ? 'rotate-180' : ''}`} />
        </button>
      )}
    </>
  );
};
