import { Link } from 'react-router-dom';
import { ArrowRight, Star } from 'lucide-react';
import { type Categoria } from '../api/categoria';
import { IMAGEN_RESPALDO_CLASE, optimizarCloudinary } from '../imagenes';
import { MESES_ACCESO } from '../modulos';
import { tituloVisible } from '../titulos';

interface Props {
  servicio: Categoria;
  flippedCard: string | number | null;
  setFlippedCard: (id: string | null) => void;
}

/**
 * Tarjeta que se da vuelta: al frente la foto y el título; al dorso la misma foto difuminada
 * con la descripción, los datos de la clase y el enlace. En computadora gira al pasar el mouse,
 * en el celular al tocarla y con teclado al llegar al enlace (focus-within).
 */
export const TarjetaClase = ({ servicio, flippedCard, setFlippedCard }: Props) => {
  const isFlipped = flippedCard === servicio.id;
  const imagenFondo = optimizarCloudinary(servicio.imagenTarjeta || servicio.imagenHero || IMAGEN_RESPALDO_CLASE, 800);
  const titulo = tituloVisible(servicio.titulo);
  const datos = [
    { valor: servicio.cantidadVideos || 0, nombre: 'Videos' },
    { valor: servicio.duracionTotalFormateada || '0m', nombre: 'Total' },
    { valor: MESES_ACCESO, nombre: 'Meses de acceso' },
  ];
  // El contenido del dorso aparece con el giro.
  const aparecer = isFlipped
    ? 'opacity-100 translate-y-0'
    : 'opacity-0 translate-y-6 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0';

  return (
    <div
      className="relative w-full h-full group [perspective:1400px] cursor-pointer shrink-0"
      onClick={() => setFlippedCard(isFlipped ? null : servicio.id)}
    >
      <div
        className={`relative w-full h-full rounded-[30px] transition-transform duration-700 [transform-style:preserve-3d] lg:group-hover:[transform:rotateY(180deg)] group-focus-within:[transform:rotateY(180deg)] shadow-xl ${isFlipped ? '[transform:rotateY(180deg)]' : ''}`}
      >
        {/* Frente */}
        <div className="absolute inset-0 [backface-visibility:hidden] rounded-[30px] overflow-hidden bg-[#111]">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${imagenFondo})` }} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111] from-[8%] via-[#111]/35 via-55% to-transparent" />

          {servicio.destacada && (
            <span className="absolute top-5 right-5 flex items-center gap-1.5 rounded-full bg-[#d7f250] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#131313]">
              <Star size={11} fill="currentColor" /> Destacada
            </span>
          )}

          <div className="absolute inset-x-6 bottom-5 sm:inset-x-7">
            <h3 className="font-principal text-4xl sm:text-5xl font-bold uppercase leading-[0.95] tracking-tight text-white wrap-break-word">
              {titulo}
            </h3>
            <span className="mt-2 block font-cursiva text-2xl text-[#d7f250]">ver más ↻</span>
          </div>
        </div>

        {/* Dorso: la misma foto difuminada, más oscura hacia abajo */}
        <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(1px)] rounded-[30px] overflow-hidden bg-[#111]">
          <div className="absolute inset-0 bg-cover bg-center blur-[6px] scale-125" style={{ backgroundImage: `url(${imagenFondo})` }} />
          <div className="absolute inset-0 bg-gradient-to-b from-[#111]/25 via-[#111]/80 via-45% to-[#111] to-[92%]" />

          <div className="relative z-10 flex h-full flex-col p-6 sm:p-7 text-center text-white">
            <div className={`pt-4 sm:pt-7 transition-all duration-700 delay-100 ${aparecer}`}>
              <h4 className="font-principal text-2xl sm:text-[34px] font-bold uppercase leading-none tracking-tight text-[#d7f250] wrap-break-word">
                {titulo}
              </h4>
              <p className="mt-4 text-[13px] sm:text-[15px] leading-relaxed text-gray-300 line-clamp-4 sm:line-clamp-5 wrap-break-word">
                {servicio.descripcionCard || 'Descripción no disponible.'}
              </p>
            </div>

            <div className={`mt-auto transition-all duration-700 delay-200 ${aparecer}`}>
              <dl className="mb-5 grid grid-cols-3 border-t border-white/15 pt-4">
                {datos.map(({ valor, nombre }) => (
                  // El valor se ve arriba del nombre; en el código va primero el nombre (dt antes que dd).
                  <div key={nombre} className="flex flex-col-reverse justify-end">
                    <dt className="mt-1.5 text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-gray-400">{nombre}</dt>
                    <dd className="font-principal text-xl sm:text-[26px] font-bold leading-none">{valor}</dd>
                  </div>
                ))}
              </dl>
              {/* Con teclado: al llegar con Tab a este enlace la tarjeta se da vuelta (focus-within). */}
              <Link
                to={`/categorias/${servicio.id}`}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Ver la clase ${titulo}`}
                className="group/btn flex items-center justify-between rounded-2xl bg-[#d7f250] px-5 py-3.5 sm:py-4 font-principal text-base sm:text-lg font-bold uppercase tracking-wide text-[#131313] outline-none transition-colors duration-300 hover:bg-white focus-visible:ring-4 focus-visible:ring-white/70"
              >
                Ver clase
                <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover/btn:translate-x-1.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
