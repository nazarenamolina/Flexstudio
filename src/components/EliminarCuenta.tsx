import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { AlertTriangle, Eye, EyeOff, Loader2, Trash2, Undo2 } from 'lucide-react';
import { obtenerMiPerfilRequest } from '../api/usuario';
import { DIAS_HASTA_BORRAR_CUENTA, desestimarBajaRequest, formatearFechaBaja, programarBajaRequest } from '../api/bajaCuenta';
import { claseAvisoError, claseBotonOjo, claseCampo, claseEtiqueta } from '../pages/auth/estilos';

const claseTarjeta = 'border p-6 md:p-8 rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)]';

/**
 * "Eliminar mi cuenta" en Mi perfil. La cuenta se borra a los 7 días; mientras tanto se puede
 * desestimar desde acá o con el enlace del correo.
 */
export const EliminarCuenta = () => {
  const queryClient = useQueryClient();
  const { data: perfil } = useQuery({ queryKey: ['mi-perfil-baja'], queryFn: obtenerMiPerfilRequest });
  const bajaProgramadaPara: string | null = perfil?.bajaProgramadaPara ?? null;

  const [confirmando, setConfirmando] = useState(false);
  const [contrasena, setContrasena] = useState('');
  const [verContrasena, setVerContrasena] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const actualizar = (estado: { bajaProgramadaPara: string | null }) =>
    queryClient.setQueryData(['mi-perfil-baja'], (anterior: object | undefined) => ({ ...anterior, ...estado }));

  const programar = useMutation({
    mutationFn: () => programarBajaRequest(contrasena),
    onSuccess: (estado) => {
      actualizar(estado);
      setConfirmando(false);
      setContrasena('');
      toast.success('Programamos la baja de tu cuenta. Te enviamos un correo.');
    },
    onError: (e) => setError(typeof e === 'string' ? e : 'No pudimos programar la baja.'),
  });

  const desestimar = useMutation({
    mutationFn: desestimarBajaRequest,
    onSuccess: (estado) => {
      actualizar(estado);
      toast.success('Desestimaste la baja: tu cuenta sigue activa.');
    },
    onError: (e) => toast.error(typeof e === 'string' ? e : 'No pudimos desestimar la baja.'),
  });

  // La cuenta de administración no se da de baja desde acá.
  if (!perfil || perfil.rol === 'ADMIN') return null;

  if (bajaProgramadaPara) {
    return (
      <section aria-labelledby="titulo-baja" className={`${claseTarjeta} mt-6 border-amber-200 bg-amber-50`}>
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" aria-hidden="true" />
            <div>
              <h2 id="titulo-baja" className="font-principal text-2xl uppercase text-[#131313]">Tu cuenta se elimina el {formatearFechaBaja(bajaProgramadaPara)}</h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-700">
                Ese día borramos tus datos personales y ya no vas a poder entrar ni ver tus clases. Si cambiaste de opinión, desestimá la baja.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => desestimar.mutate()}
            disabled={desestimar.isPending}
            className="flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#131313] px-6 py-3.5 font-principal text-lg font-bold uppercase text-white transition-colors hover:bg-[#d7f250] hover:text-[#131313] disabled:opacity-60 cursor-pointer"
          >
            {desestimar.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Undo2 className="h-5 w-5" />} Desestimar la baja
          </button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="titulo-baja" className={`${claseTarjeta} mt-6 border-neutral-100 bg-white`}>
      <div className="flex items-center gap-3">
        <Trash2 className="h-6 w-6 text-[#131313]" aria-hidden="true" />
        <h2 id="titulo-baja" className="font-principal text-2xl uppercase text-[#131313]">Eliminar mi cuenta</h2>
      </div>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-600">
        Tu cuenta se elimina {DIAS_HASTA_BORRAR_CUENTA} días después de pedirlo y hasta entonces podés desestimar la baja. Al eliminarla borramos tus datos personales y tu progreso, y perdés el acceso a los meses que tengas vigentes. Tus compras quedan registradas sin tus datos.
      </p>

      {!confirmando ? (
        <button
          type="button"
          onClick={() => { setConfirmando(true); setError(null); }}
          className="mt-5 flex items-center gap-2 rounded-2xl border-2 border-red-600 px-5 py-3 font-principal font-bold uppercase text-red-600 transition-colors hover:bg-red-600 hover:text-white cursor-pointer"
        >
          <Trash2 className="h-4 w-4" /> Eliminar mi cuenta
        </button>
      ) : (
        <form
          onSubmit={(e) => { e.preventDefault(); setError(null); if (contrasena) programar.mutate(); }}
          className="mt-5 max-w-md space-y-4"
        >
          <div>
            <label htmlFor="baja-contrasena" className={claseEtiqueta}>Escribí tu contraseña para confirmar</label>
            <div className="relative">
              <input
                id="baja-contrasena"
                type={verContrasena ? 'text' : 'password'}
                autoComplete="current-password"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                className={`${claseCampo()} pr-12`}
                autoFocus
              />
              <button type="button" onClick={() => setVerContrasena((v) => !v)} aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'} className={claseBotonOjo}>
                {verContrasena ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {error && <p role="alert" className={claseAvisoError}>{error}</p>}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={!contrasena || programar.isPending}
              className="flex items-center gap-2 rounded-2xl bg-red-600 px-5 py-3 font-principal font-bold uppercase text-white transition-colors hover:bg-red-700 disabled:opacity-50 cursor-pointer"
            >
              {programar.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Eliminar en {DIAS_HASTA_BORRAR_CUENTA} días
            </button>
            <button
              type="button"
              onClick={() => { setConfirmando(false); setContrasena(''); setError(null); }}
              className="rounded-2xl border-2 border-[#131313] px-5 py-3 font-principal font-bold uppercase text-[#131313] transition-colors hover:bg-[#131313] hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
