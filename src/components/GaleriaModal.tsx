import { Fragment, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Image as ImageIcon, Loader2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { eliminarImagenGaleriaRequest, obtenerGaleriaRequest, type RespuestaGaleria } from '../api/galeria';
import { mensajeDeError } from '../api/errores';
import { optimizarCloudinary } from '../imagenes';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelectImagen: (url: string) => void;
}

export const GaleriaModal = ({ isOpen, onClose, onSelectImagen }: Props) => {
  const {data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading} = useInfiniteQuery({
    queryKey: ['galeria-cloudinary'],
    queryFn: ({ pageParam }) => obtenerGaleriaRequest(pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage: RespuestaGaleria) => lastPage.nextCursor || undefined,
    enabled: isOpen,
  });

  const imagenes = data?.pages.flatMap((page: RespuestaGaleria) => page.imagenes) || [];

  // Borrar a mano: primero se confirma en la misma miniatura. El back no deja borrar una imagen en uso.
  const queryClient = useQueryClient();
  const [aBorrar, setABorrar] = useState<string | null>(null);
  const borrar = useMutation({
    mutationFn: (publicId: string) => eliminarImagenGaleriaRequest(publicId),
    onSuccess: (_r, publicId) => {
      // Se quita de la lista al instante, sin volver a pedir todas las páginas.
      queryClient.setQueryData(['galeria-cloudinary'], (anterior: { pages: RespuestaGaleria[]; pageParams: unknown[] } | undefined) => anterior && {
        ...anterior,
        pages: anterior.pages.map((pagina) => ({ ...pagina, imagenes: pagina.imagenes.filter((img) => img.publicId !== publicId) })),
      });
      toast.success('Imagen borrada');
      setABorrar(null);
    },
    onError: (error) => {
      toast.error(mensajeDeError(error, 'No se pudo borrar la imagen.'), { duration: 8000 });
      setABorrar(null);
    },
  });
  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        
        {/* Fondo oscuro blureado */}
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/80" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            
            {/* Panel del Modal */}
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-5xl h-[85vh] flex flex-col transform overflow-hidden rounded-3xl bg-[#131313] border border-gray-800 text-left align-middle shadow-2xl transition-all">
                
                {/* HEADER DEL MODAL */}
                <div className="flex items-center justify-between p-6 border-b border-gray-800 shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#d7f250]/10 flex items-center justify-center">
                      <ImageIcon className="text-[#d7f250] w-5 h-5" />
                    </div>
                    <div>
                      <Dialog.Title as="h3" className="text-xl font-bold text-white tracking-wide uppercase italic">
                        Biblioteca de Medios
                      </Dialog.Title>
                      <p className="text-xs text-gray-400">Elegí una imagen o borrá las que ya no uses (las que están en uso no se pueden borrar)</p>
                    </div>
                  </div>
                  <button 
                    onClick={onClose}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-colors outline-none focus:ring-2 focus:ring-[#d7f250]"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                {/* CONTENIDO (GRILLA) */}
                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                  {isLoading ? (
                    <div className="flex h-full items-center justify-center">
                      <Loader2 className="w-10 h-10 animate-spin text-[#d7f250]" />
                    </div>
                  ) : imagenes.length === 0 ? (
                    <div className="flex flex-col h-full items-center justify-center text-gray-500">
                      <ImageIcon className="w-16 h-16 mb-4 opacity-50" />
                      <p>No hay imágenes en tu galería de Cloudinary aún.</p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {imagenes.map((img) => (
                          <div 
                            key={img.publicId}
                            onClick={() => {
                              onSelectImagen(img.url);
                              onClose();
                            }}
                            className="group relative aspect-square rounded-xl overflow-hidden cursor-pointer border-2 border-transparent hover:border-[#d7f250] transition-all bg-gray-900"
                          >
                            <img 
                              src={optimizarCloudinary(img.url, 300)} 
                              alt="Miniatura Cloudinary" 
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                              <span className="opacity-0 group-hover:opacity-100 bg-[#d7f250] text-black text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-widest transform translate-y-4 group-hover:translate-y-0 transition-all">
                                Elegir
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label="Borrar la imagen"
                              title="Borrar la imagen"
                              onClick={(e) => { e.stopPropagation(); setABorrar(img.publicId); }}
                              className="absolute top-2 right-2 z-10 p-1.5 rounded-lg bg-black/70 text-white/80 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-red-500 hover:text-white transition-all cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                            {aBorrar === img.publicId && (
                              // Confirmación sobre la misma miniatura: un clic acá no elige la imagen.
                              <div onClick={(e) => e.stopPropagation()} className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/85 p-3 text-center cursor-default">
                                <p className="text-xs font-bold text-white">¿Borrar esta imagen?</p>
                                <p className="text-[10px] text-gray-400">Se borra de la nube y no se puede recuperar.</p>
                                <div className="flex gap-1.5">
                                  <button type="button" onClick={() => setABorrar(null)} disabled={borrar.isPending} className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/10 cursor-pointer">
                                    No
                                  </button>
                                  <button type="button" onClick={() => borrar.mutate(img.publicId)} disabled={borrar.isPending} className="flex items-center gap-1 rounded-full bg-red-500 px-3 py-1 text-[11px] font-bold text-white hover:bg-red-600 cursor-pointer disabled:opacity-60">
                                    {borrar.isPending && <Loader2 size={12} className="animate-spin" />} Borrar
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      {hasNextPage && (
                        <div className="mt-8 flex justify-center pb-4">
                          <button
                            onClick={() => fetchNextPage()}
                            disabled={isFetchingNextPage}
                            className="flex items-center gap-2 px-6 py-3 border border-gray-700 text-white rounded-full hover:bg-gray-800 transition-colors disabled:opacity-50 outline-none focus:ring-2 focus:ring-[#d7f250]"
                          >
                            {isFetchingNextPage ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                            {isFetchingNextPage ? 'Cargando...' : 'Cargar más imágenes'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>

              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};