import { Fragment, useState } from 'react';
import { Transition } from '@headlessui/react';
import { ShoppingCart, X, ArrowRight, Trash2 } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCartStore } from '../store/cartStore';
import { useMoneda } from '../hooks/useMoneda';
import { useSincronizarCarrito } from '../hooks/useSincronizarCarrito';
import { BagHeart } from 'react-bootstrap-icons';
import { IMAGEN_RESPALDO_CLASE, optimizarCloudinary } from '../imagenes';
import { MESES_ACCESO } from '../modulos';
import { tituloVisible } from '../titulos';

export const FloatingCart = () => {
  const navigate = useNavigate();
  const cartItems = useCartStore((state) => state.cartItems);
  const removeFromCart = useCartStore((state) => state.removeFromCart);
  const { moneda } = useMoneda();
  const [minimizado, setMinimizado] = useState(true);
  useSincronizarCarrito();

  const { pathname } = useLocation();

  // En el carrito y el checkout ya se ve la compra: el botón flotante tapaba el resumen y los campos.
  if (cartItems.length === 0 || pathname === '/carrito' || pathname.startsWith('/checkout')) return null;

  const total = cartItems.reduce((acc, item) => {
    const precio = moneda === 'ARS' ? item.precioArs : item.precioUsd;
    return acc + Number(precio || 0);
  }, 0);

  const simbolo = moneda === 'ARS' ? '$' : 'U$D ';
  const totalFormateado = moneda === 'ARS' ? total.toLocaleString('es-AR') : total.toFixed(2);

  return (
    <>
      <Transition show={!minimizado} as={Fragment}>
        <div className="fixed inset-0 z-50 flex justify-end">
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div
              className="fixed inset-0 bg-black/30"
              onClick={() => setMinimizado(true)}
            />
          </Transition.Child>

          <Transition.Child
            as={Fragment}
            enter="transform transition ease-out duration-500"
            enterFrom="translate-x-full"
            enterTo="translate-x-0"
            leave="transform transition ease-in duration-300"
            leaveFrom="translate-x-0"
            leaveTo="translate-x-full"
          >
            <div className="bg-white bg-[url('https://res.cloudinary.com/dmp7mcwie/image/upload/f_auto,q_auto/v1774312699/fondo_hwrosv.png')] relative w-full sm:max-w-md h-full shadow-2xl flex flex-col pointer-events-auto">
              <div className="px-6 pt-6 pb-6 border-b border-gray-200 relative">
                <button
                  onClick={() => setMinimizado(true)}
                  aria-label="Cerrar carrito"
                  className="absolute top-6 right-5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-2 rounded-full transition-all"
                >
                  <X size={20} strokeWidth={2} />
                </button>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#d7f250] to-[#b8d940] flex items-center justify-center shadow-sm">
                    <BagHeart className="w-5 h-5 text-gray-900" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-principal text-gray-900 tracking-tight">
                      Tu Carrito
                    </h2>
                    <p className="text-xs text-gray-500 font-medium">
                      Se compra de a un mes
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[url('https://res.cloudinary.com/dmp7mcwie/image/upload/f_auto,q_auto/v1774312699/fondo_hwrosv.png')]">
                {cartItems.map((item) => {
                  const precioItem = moneda === 'ARS' ? item.precioArs : item.precioUsd;
                  const precioItemFormateado = moneda === 'ARS'
                    ? Number(precioItem || 0).toLocaleString('es-AR')
                    : Number(precioItem || 0).toFixed(2);

                  return (
                    <div
                      key={item.id}
                      className="relative bg-[#d7f250]/80 w-full rounded-2xl p-4 flex gap-4 shadow-sm hover:shadow-md hover:border-[#d7f250]/30 transition-all duration-300 group"
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 shadow-sm border border-white/20">
                        <img
                          src={optimizarCloudinary(item.imagenTarjeta || IMAGEN_RESPALDO_CLASE, 240)}
                          alt={tituloVisible(item.titulo)}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>

                      <div className="flex-1 flex flex-col justify-between min-w-0">
                        <div className="pr-8">
                          <h3 className="text-sm font-bold text-[#131313] uppercase leading-tight line-clamp-2">
                            {tituloVisible(item.titulo)}
                          </h3>
                          <p className="text-[10px] text-[#131313]/70 font-bold uppercase tracking-wider mt-1">
                            {item.nombreModulo} · {MESES_ACCESO} meses de acceso
                          </p>
                        </div>

                        <div className="flex justify-between items-end mt-2">
                          <p className="text-lg font-bold text-[#131313]">
                            <span className="text-[10px] font-medium text-gray-400 mr-0.5">{simbolo}</span>
                            {precioItemFormateado}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="absolute bottom-3 right-3 p-2 bg-[#131313] rounded-lg text-white hover:bg-red-600 transition-colors cursor-pointer"
                        title="Quitar clase"
                        aria-label={`Quitar ${tituloVisible(item.titulo)} del carrito`}
                      >
                        <Trash2 size={16} strokeWidth={2} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="px-6 py-5 bg-white bg-[url('https://res.cloudinary.com/dmp7mcwie/image/upload/f_auto,q_auto/v1774312699/fondo_hwrosv.png')] border-t border-white/10 shadow-[0_-4px_20px_rgba(0,0,0,0.3)]">
                <div className="flex justify-between items-center mb-4 pb-4 border-b border-white/10">
                  <span className="text-xl font-principal uppercase tracking-wider">
                    Subtotal
                  </span>
                  <span className="text-2xl font-bold">
                    <span className="text-sm font-medium text-gray-800 mr-0.5">{simbolo}</span>
                    {totalFormateado}
                  </span>
                </div>

                <button
                  onClick={() => {
                    setMinimizado(true);
                    navigate('/carrito');
                  }}
                  className="w-full rounded-2xl bg-[#d7f250] py-4 font-bold text-gray-900 text-sm flex items-center justify-center gap-2 transition-all duration-400 hover:bg-[#131313] hover:text-white cursor-pointer"
                >
                  Finalizar Compra
                  <ArrowRight size={18} strokeWidth={2.5} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </Transition.Child>
        </div>
      </Transition>

      <Transition
        show={minimizado}
        as={Fragment}
        enter="transform transition ease-out duration-400 delay-300"
        enterFrom="scale-0 opacity-0"
        enterTo="scale-100 opacity-100"
        leave="transform transition ease-in duration-200"
        leaveFrom="scale-100 opacity-100"
        leaveTo="scale-0 opacity-0"
      >
        <div className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-50">
          <button
            onClick={() => setMinimizado(false)}
            aria-label={`Abrir carrito (${cartItems.length})`}
            className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-[#d7f250] text-gray-900 duration-300 cursor-pointer"
          >
            <ShoppingCart size={24} className="sm:w-[26px] sm:h-[26px]" strokeWidth={2} />

            {cartItems.length > 0 && (
              <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-[11px] font-bold text-white shadow-lg">
                {cartItems.length}
              </span>
            )}
          </button>
        </div>
      </Transition>
    </>
  );
};
