import { useQuery } from '@tanstack/react-query';
import { obtenerProgresosRequest } from '../api/progresos';
import { optimizarCloudinary } from '../imagenes';
import { ScrollReveal } from './ScrollReveal';
import { TituloSeccion, contenedorPublico } from './TituloSeccion';

// Con pocas fotos la cinta no llena la pantalla: se repiten hasta tener al menos estas por vuelta.
const MINIMO_POR_VUELTA = 8;
// Segundos que tarda cada foto en pasar: con más fotos la vuelta dura más, pero la velocidad es la misma.
const SEGUNDOS_POR_FOTO = 7;

/**
 * Carrusel infinito de fotos de progreso (antes y después). Se mueve solo y se frena al pasar el
 * mouse. Las fotos se cargan desde el panel, en la sección del carrusel; sin fotos no se muestra.
 */
export const CarruselProgresos = () => {
  const { data: fotos = [] } = useQuery({ queryKey: ['progresos'], queryFn: obtenerProgresosRequest, staleTime: 5 * 60 * 1000 });
  if (fotos.length === 0) return null;

  const repeticiones = Math.ceil(MINIMO_POR_VUELTA / fotos.length);
  const vuelta = Array.from({ length: repeticiones }, () => fotos).flat();
  const duracion = vuelta.length * SEGUNDOS_POR_FOTO;

  return (
    <section aria-labelledby="titulo-progresos" className="pt-20 md:pt-28">
      <ScrollReveal direction="up" className={`${contenedorPublico} mb-10 md:mb-12`}>
        <TituloSeccion id="titulo-progresos" cursiva="lo que podés lograr">Progresos</TituloSeccion>
        <p className="mt-4 max-w-[52ch] leading-[1.7] text-[#5d5a52]">
          Así se ve el avance entrenando con constancia: de a poco, a tu ritmo y desde tu casa.
        </p>
      </ScrollReveal>
      {/* La cinta se corta en los márgenes de la página, a la altura de las fotos de "En clase". */}
      <div className={contenedorPublico}>
      <div className="group overflow-hidden pb-2 [mask-image:linear-gradient(90deg,transparent,#000_3%,#000_97%,transparent)]">
        <ul
          className="flex w-max animate-[cinta-progresos_var(--duracion)_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:[animation-duration:calc(var(--duracion)*3)]"
          style={{ '--duracion': `${duracion}s` } as React.CSSProperties}
        >
          {/* La vuelta va dos veces para que el loop no tenga corte; la copia no se lee. */}
          {[0, 1].map((copia) =>
            vuelta.map((foto, i) => (
              <li key={`${copia}-${i}-${foto.id}`} aria-hidden={copia === 1 || i >= fotos.length ? true : undefined} className="mr-3 md:mr-4 w-[68vw] max-w-[340px] shrink-0 md:w-[300px] lg:w-[340px]">
                <img
                  src={optimizarCloudinary(foto.imagenUrl, 700)}
                  alt={`Ejemplo de progreso ${(i % fotos.length) + 1}`}
                  loading="lazy"
                  draggable={false}
                  className="aspect-[4/5] w-full rounded-[22px] bg-[#e9e7df] object-cover"
                />
              </li>
            )),
          )}
        </ul>
      </div>
      </div>
    </section>
  );
};
