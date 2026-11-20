import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { accionBajaConTokenRequest, DIAS_HASTA_BORRAR_CUENTA, formatearFechaBaja } from '../api/bajaCuenta';
import { useTituloPagina } from '../hooks/useTituloPagina';
import { claseAvisoError, claseBotonPrincipal, claseEnlace, claseTarjeta } from './auth/estilos';

type Accion = 'confirmar' | 'desestimar';

const TEXTOS: Record<Accion, { titulo: string; explicacion: string; boton: string }> = {
  confirmar: {
    titulo: 'Confirmar la baja de tu cuenta',
    explicacion: `Tu cuenta se va a eliminar ${DIAS_HASTA_BORRAR_CUENTA} días después de confirmar. Ese día borramos tus datos personales y tu progreso, y perdés el acceso a tus clases. Hasta entonces podés desestimar la baja con el enlace que te vamos a enviar por correo.`,
    boton: 'Confirmar la baja',
  },
  desestimar: {
    titulo: 'Desestimar la baja de tu cuenta',
    explicacion: 'Si desestimás la baja, tu cuenta no se elimina y podés seguir usando Flex Studio como siempre.',
    boton: 'Desestimar la baja',
  },
};

/**
 * Destino de los enlaces del correo de baja. La acción se hace al tocar el botón y no al abrir la
 * página: los filtros de correo abren los enlaces solos para revisarlos.
 */
export const BajaCuentaPage = () => {
  const [parametros] = useSearchParams();
  const accion: Accion = parametros.get('accion') === 'desestimar' ? 'desestimar' : 'confirmar';
  const token = parametros.get('token') ?? '';
  const textos = TEXTOS[accion];
  useTituloPagina(textos.titulo);

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ bajaProgramadaPara: string | null } | null>(null);

  const ejecutar = async () => {
    setEnviando(true);
    setError(null);
    try {
      setResultado(await accionBajaConTokenRequest(accion, token));
    } catch (e) {
      setError(typeof e === 'string' ? e : 'No pudimos completar el pedido.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="min-h-screen px-4 pb-12 pt-[100px] sm:px-6 lg:pt-[112px]">
      <div className={`${claseTarjeta} mx-auto w-full max-w-xl p-6 text-[#131313] sm:p-10`}>
        <h1 className="mb-5 font-principal text-4xl font-bold uppercase leading-tight tracking-tight">{textos.titulo}</h1>

        {resultado ? (
          <div role="status" className="flex flex-col items-center gap-4 text-center">
            <CheckCircle2 className="h-14 w-14" aria-hidden="true" />
            {resultado.bajaProgramadaPara ? (
              <p className="text-lg leading-relaxed">
                Tu cuenta se elimina el <strong>{formatearFechaBaja(resultado.bajaProgramadaPara)}</strong>. Te enviamos un correo con el enlace para desestimar la baja si cambiás de opinión.
              </p>
            ) : (
              <p className="text-lg leading-relaxed">Desestimaste la baja: tu cuenta sigue activa.</p>
            )}
            <Link to="/" className={claseEnlace}>Volver al inicio</Link>
          </div>
        ) : !token ? (
          <p role="alert" className={claseAvisoError}>El enlace está incompleto. Abrilo de nuevo desde el correo.</p>
        ) : (
          <>
            <p className="mb-6 leading-relaxed text-neutral-700">{textos.explicacion}</p>
            {error && <p role="alert" className={`${claseAvisoError} mb-5`}>{error}</p>}
            <button type="button" onClick={ejecutar} disabled={enviando} className={claseBotonPrincipal}>
              {enviando ? <><Loader2 className="h-5 w-5 animate-spin" /> Enviando…</> : textos.boton}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
