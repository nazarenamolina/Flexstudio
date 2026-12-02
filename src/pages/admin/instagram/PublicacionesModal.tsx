import { Fragment, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Camera, Check, Film, Layers, Loader2, Plus, RefreshCw, X } from 'lucide-react';
import { agregarFotoInstagramRequest, obtenerPublicacionesRequest } from '../../../api/instagram';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  usuario: string | null;
  /** Cuántas fotos entran todavía en el inicio. */
  cupo: number;
}

const TIPO = {
  VIDEO: { icono: Film, texto: 'Reel: se usa la portada' },
  CAROUSEL_ALBUM: { icono: Layers, texto: 'Carrusel: se usa la primera foto' },
} as const;

/**
 * Modal para sumar publicaciones de Instagram al inicio (mismo estilo que la galería de imágenes).
 * Se eligen varias a la vez; se agregan en el orden en que se tocaron, al final del mosaico.
 */
export const PublicacionesModal = ({ isOpen, onClose, usuario, cupo }: Props) => {
  const queryClient = useQueryClient();
  const [elegidas, setElegidas] = useState<string[]>([]);
  const [agregando, setAgregando] = useState<number | null>(null);
  const publicaciones = useQuery({
    queryKey: ['instagram', 'publicaciones'],
    queryFn: obtenerPublicacionesRequest,
    enabled: isOpen,
    retry: false,
    // Los links de vista previa de Instagram vencen: mejor volver a pedirlos al abrir.
    staleTime: 5 * 60 * 1000,
  });

  const quedan = cupo - elegidas.length;
  const ocupado = agregando !== null;

  const cerrar = () => {
    if (ocupado) return;
    setElegidas([]);
    onClose();
  };

  const alternar = (id: string) => setElegidas((lista) =>
    lista.includes(id) ? lista.filter((x) => x !== id) : lista.length < cupo ? [...lista, id] : lista);

  /** De a una, para respetar el orden y el límite del back. Si una falla, se avisa y se sigue con las que ya entraron. */
  const agregar = async () => {
    let agregadas = 0;
    setAgregando(0);
    try {
      for (const id of elegidas) {
        await agregarFotoInstagramRequest(id);
        agregadas++;
        setAgregando(agregadas);
      }
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'No se pudo agregar una de las fotos');
    } finally {
      setAgregando(null);
      await queryClient.invalidateQueries({ queryKey: ['instagram'] });
      if (agregadas) {
        toast.success(agregadas === 1 ? 'Foto agregada al inicio' : `${agregadas} fotos agregadas al inicio`);
        setElegidas([]);
        onClose();
      }
    }
  };

  const lista = publicaciones.data ?? [];

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={cerrar}>
        <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0">
          <div className="fixed inset-0 bg-black/80" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          {/* En celular el panel sube desde abajo y ocupa casi toda la pantalla. */}
          <div className="flex min-h-full items-end justify-center sm:items-center sm:p-4">
            <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0 translate-y-6 sm:translate-y-0 sm:scale-95" enterTo="opacity-100 translate-y-0 sm:scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 translate-y-0 sm:scale-100" leaveTo="opacity-0 translate-y-6 sm:translate-y-0 sm:scale-95">
              <Dialog.Panel className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border border-b-0 border-gray-800 bg-[#131313] text-left shadow-2xl sm:h-[85vh] sm:rounded-3xl sm:border-b">
                {/* Cabecera */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-800 p-4 sm:px-6 sm:py-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#d7f250]/10">
                      <Camera className="h-5 w-5 text-[#d7f250]" />
                    </div>
                    <div className="min-w-0">
                      <Dialog.Title as="h3" className="text-lg font-bold uppercase italic tracking-wide text-white sm:text-xl">Tus publicaciones</Dialog.Title>
                      <p className="truncate text-xs text-gray-400">
                        {usuario && `@${usuario} · `}{quedan > 0 ? <>Podés elegir <b className="text-[#d7f250]">{quedan}</b> más</> : 'Llegaste al máximo de fotos'}
                      </p>
                    </div>
                  </div>
                  <button type="button" onClick={cerrar} aria-label="Cerrar" className="rounded-full p-2 text-gray-400 outline-none transition-colors hover:bg-gray-800 hover:text-white focus:ring-2 focus:ring-[#d7f250] cursor-pointer">
                    <X className="h-6 w-6" />
                  </button>
                </div>

                {/* Grilla */}
                <div className="flex-1 overflow-y-auto p-3 sm:p-6 custom-scrollbar">
                  {publicaciones.isLoading ? (
                    <div className="flex h-full items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-[#d7f250]" /></div>
                  ) : publicaciones.isError ? (
                    <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-200">
                      {typeof (publicaciones.error as unknown) === 'string' ? String(publicaciones.error) : 'No se pudieron traer las publicaciones.'}
                    </div>
                  ) : lista.length === 0 ? (
                    <p className="flex h-full items-center justify-center text-sm text-gray-500">La cuenta no tiene publicaciones.</p>
                  ) : (
                    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-5">
                      {lista.map((p, i) => {
                        const tipo = p.tipo === 'IMAGE' ? null : TIPO[p.tipo];
                        const orden = elegidas.indexOf(p.id);
                        const marcada = orden >= 0;
                        const bloqueada = !p.elegida && !marcada && quedan <= 0;
                        return (
                          <li key={p.id}>
                            <button type="button" onClick={() => !p.elegida && alternar(p.id)} disabled={ocupado || bloqueada} aria-disabled={p.elegida}
                              aria-pressed={marcada} aria-label={`Publicación ${i + 1}${p.elegida ? ', ya está en el inicio' : ''}`}
                              className={`group relative block aspect-square w-full overflow-hidden rounded-xl bg-gray-900 transition-all ${p.elegida ? 'cursor-default' : 'cursor-pointer'} ${marcada ? 'ring-[3px] ring-inset ring-[#d7f250]' : p.elegida ? '' : 'hover:ring-2 hover:ring-inset hover:ring-[#d7f250]/60'} ${bloqueada ? 'opacity-35 cursor-not-allowed' : ''}`}>
                              {p.vistaPrevia
                                ? <img src={p.vistaPrevia} alt={p.texto ?? ''} loading="lazy" className={`h-full w-full object-cover transition-transform duration-300 ${marcada ? 'scale-[0.92] rounded-lg' : p.elegida ? 'opacity-35' : 'group-hover:scale-105'}`} />
                                : <span className="grid h-full place-items-center text-xs text-gray-500">Sin vista previa</span>}
                              {!p.elegida && (
                                <span className={`absolute left-1.5 top-1.5 grid h-[22px] w-[22px] place-items-center rounded-full border-2 font-principal text-xs text-[#131313] sm:left-2 sm:top-2 sm:h-[26px] sm:w-[26px] sm:text-sm ${marcada ? 'border-[#d7f250] bg-[#d7f250]' : 'border-white/85 bg-black/35'}`}>
                                  {marcada ? orden + 1 : ''}
                                </span>
                              )}
                              {tipo && (
                                <span title={tipo.texto} className="absolute right-1.5 top-1.5 rounded-lg bg-black/60 p-1 text-white sm:right-2 sm:top-2"><tipo.icono size={14} aria-label={tipo.texto} /></span>
                              )}
                              {p.elegida && (
                                <span className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1 rounded-full bg-black/70 py-1.5 text-[9px] font-bold uppercase text-[#d7f250] sm:inset-x-2 sm:bottom-2 sm:text-[10px] sm:tracking-wider">
                                  <Check size={12} className="shrink-0" /> En el inicio
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Pie */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-gray-800 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:flex-nowrap sm:px-6 sm:py-3.5">
                  <button type="button" onClick={() => publicaciones.refetch()} disabled={publicaciones.isFetching || ocupado}
                    className="flex items-center gap-1.5 px-1 py-2 text-[11px] font-bold uppercase tracking-widest text-gray-400 transition-colors hover:text-white disabled:opacity-40 cursor-pointer">
                    <RefreshCw size={15} className={publicaciones.isFetching ? 'animate-spin' : ''} /> Actualizar
                  </button>
                  <span className="text-sm text-gray-400">
                    {ocupado ? `Agregando ${agregando} de ${elegidas.length}…` : elegidas.length ? <><b className="text-white">{elegidas.length}</b> {elegidas.length === 1 ? 'elegida' : 'elegidas'}</> : 'Tocá las que quieras sumar'}
                  </span>
                  <div className="flex w-full gap-2 sm:w-auto">
                    <button type="button" onClick={cerrar} disabled={ocupado}
                      className="hidden rounded-full border border-white/20 px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 disabled:opacity-40 sm:block cursor-pointer">Cancelar</button>
                    <button type="button" onClick={() => void agregar()} disabled={!elegidas.length || ocupado}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#d7f250] px-5 py-3 text-[11px] font-black uppercase tracking-widest text-[#131313] transition-colors hover:bg-[#c4dd46] disabled:opacity-40 disabled:pointer-events-none sm:flex-none cursor-pointer">
                      {ocupado ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                      {elegidas.length ? `Agregar ${elegidas.length} ${elegidas.length === 1 ? 'foto' : 'fotos'}` : 'Agregar'}
                    </button>
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};
