import { useState, useMemo, useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import {ChevronLeft, ChevronRight } from 'lucide-react';
import { TarjetaClase } from './TarjetaClase';
import { type Categoria } from '../api/categoria';

interface Props {
  categorias: Categoria[];
  flippedCard: string | number | null;
  setFlippedCard: (id: string | null) => void;
}

const swipeConfidenceThreshold = 10000;

// En el celular la tarjeta del centro mide 250px y las de los costados (al 82%) se corren hasta
// dejar 14px de aire: así se ve su borde redondeado del lado de adentro y asoma un pedazo.
// 250/2 + 14 + 250*0.82/2 = 241.5px.
const consultaCelular = '(max-width: 639px)';
const suscribirCelular = (avisar: () => void) => {
  const media = window.matchMedia(consultaCelular);
  media.addEventListener('change', avisar);
  return () => media.removeEventListener('change', avisar);
};
const esCelular = () => window.matchMedia(consultaCelular).matches;
const swipePower = (offset: number, velocity: number) => Math.abs(offset) * velocity;

export const CarruselDestacadas = ({ categorias, flippedCard, setFlippedCard }: Props) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const celular = useSyncExternalStore(suscribirCelular, esCelular, () => false);
  const corrimiento = celular ? '242px' : '100%';
  const categoriasOrdenadas = useMemo(() => {
    return [...categorias].sort((a, b) => (b.destacada ? 1 : 0) - (a.destacada ? 1 : 0));
  }, [categorias]);

  if (categoriasOrdenadas.length === 0) return null;

  const next = () => {setFlippedCard(null); setCurrentIndex((prev) => (prev + 1) % categoriasOrdenadas.length);};
  const prev = () => {
    setFlippedCard(null); 
    setCurrentIndex((prev) => (prev - 1 + categoriasOrdenadas.length) % categoriasOrdenadas.length);
  };

  const getPosition = (index: number) => {
    const diff = (index - currentIndex + categoriasOrdenadas.length) % categoriasOrdenadas.length;
    if (categoriasOrdenadas.length === 1) return 'center';
    if (categoriasOrdenadas.length === 2) return diff === 0 ? 'center' : 'right';

    if (diff === 0) return 'center';
    if (diff === 1) return 'right';
    if (diff === categoriasOrdenadas.length - 1) return 'left';
    return 'hidden';
  };

  const variants = {
    // Las de los costados, en gris: la del centro es la que se lee.
    center: { x: '0%', scale: 1, zIndex: 10, opacity: 1, filter: 'grayscale(0) brightness(100%)' },
    left: { x: `-${corrimiento}`, scale: 0.82, zIndex: 5, opacity: 0.9, filter: 'grayscale(1) brightness(85%)' },
    right: { x: corrimiento, scale: 0.82, zIndex: 5, opacity: 0.9, filter: 'grayscale(1) brightness(85%)' },
    hidden: { x: '0%', scale: 0.5, zIndex: 1, opacity: 0, filter: 'grayscale(1) brightness(0%)' }
  };

  return (
    <div className="w-full overflow-hidden pb-6">
      <div className="relative w-full max-w-6xl mx-auto h-[385px] sm:h-[415px] md:h-[550px] flex justify-center items-center perspective-1000">
        {categoriasOrdenadas.map((categoria, index) => {
          const position = getPosition(index);
          const isCenter = position === 'center';

          return (
            <motion.div
              key={categoria.id}
              initial={false}
              animate={position}
              variants={variants}
              transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_e, { offset, velocity }) => {
                const swipe = swipePower(offset.x, velocity.x);
                if (swipe < -swipeConfidenceThreshold) next();
                else if (swipe > swipeConfidenceThreshold) prev();
              }}
              // El filtro gris de los costados hace que el navegador pierda las puntas redondeadas de la
              // tarjeta (que gira en 3D): se recortan acá. La del centro no, para no aplanar el giro.
              style={{ clipPath: isCenter ? 'none' : 'inset(0 round 30px)' }}
              className="absolute w-[250px] sm:w-[350px] md:w-[416px] h-[370px] sm:h-[400px] md:h-[512px]">
              {/* Capa invisible para las tarjetas laterales: Evita el Flip y mueve el carrusel */}
              {!isCenter && (
                <div 
                  className="absolute inset-0 z-50 cursor-pointer rounded-[30px]"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (position === 'left') prev();
                    if (position === 'right') next();
                  }}
                />
              )}
              {/* Solo la tarjeta del centro recibe el foco del teclado: las demás están detrás o fuera de vista. */}
              <div inert={!isCenter} className="w-full h-full">
                <TarjetaClase
                  servicio={categoria}
                  flippedCard={flippedCard}
                  setFlippedCard={setFlippedCard}
                />
              </div>
            </motion.div>
          );
        })}
        {categoriasOrdenadas.length > 1 && (
          <>
            <button type="button" onClick={prev} aria-label="Clase anterior" className="absolute left-2 md:left-0 z-20 p-4 rounded-full bg-[#161616] text-white hover:bg-[#d7f250] hover:text-[#161616] transition-colors hidden sm:block cursor-pointer">
              <ChevronLeft size={24} />
            </button>
            <button type="button" onClick={next} aria-label="Clase siguiente" className="absolute right-2 md:right-0 z-20 p-4 rounded-full bg-[#161616] text-white hover:bg-[#d7f250] hover:text-[#161616] transition-colors hidden sm:block cursor-pointer">
              <ChevronRight size={24} />
            </button>
          </>
        )}
      </div>

      {/* Celular: sin flechas, los puntos muestran cuántas clases hay y en cuál está */}
      {categoriasOrdenadas.length > 1 && (
        <div className="mt-1 flex justify-center gap-2 sm:hidden">
          {categoriasOrdenadas.map((categoria, index) => (
            <button
              key={categoria.id}
              type="button"
              onClick={() => { setFlippedCard(null); setCurrentIndex(index); }}
              aria-label={`Ver la clase ${index + 1} de ${categoriasOrdenadas.length}`}
              aria-current={index === currentIndex ? 'true' : undefined}
              className={`h-2 rounded-full transition-all cursor-pointer ${index === currentIndex ? 'w-6 bg-[#161616]' : 'w-2 bg-[#161616]/25'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};