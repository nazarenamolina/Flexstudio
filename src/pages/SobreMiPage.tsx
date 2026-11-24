import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, GraduationCap, Clock, MapPin, PersonStanding } from 'lucide-react';
import { obtenerSobreMiRequest, FOTO_BIOGRAFIA_POR_DEFECTO } from '../api/sobreMi';
import { useTituloPagina } from '../hooks/useTituloPagina';
import { ScrollReveal } from '../components/ScrollReveal';
import { TituloSeccion, contenedorPublico as contenedor } from '../components/TituloSeccion';
import { GaleriaMomentos } from '../components/GaleriaMomentos';
import { CarruselBiografia } from '../components/CarruselBiografia';

const DATOS = [
  { icono: GraduationCap, texto: 'Profesora de Educación Física' },
  { icono: PersonStanding, texto: 'Acróbata' },
  { icono: Clock, texto: 'Más de 8 años entrenando deportistas' },
  { icono: MapPin, texto: 'Yerba Buena, Tucumán' },
];
const DISCIPLINAS = ['Patinaje', 'Danza', 'Gimnasia', 'Running', 'Contorsión', 'Chicas y chicos'];

const claseBoton = 'inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-4 font-principal text-lg font-bold uppercase tracking-wide transition-colors max-sm:w-full';

/** Página Sobre mí: la biografía de Cande y la galería "Momentos". La foto y las fotos las carga ella desde el panel. */
export const SobreMiPage = () => {
  useTituloPagina('Sobre mí', 'Soy Cande Imbaud, profesora de educación física y acróbata. Hace más de 8 años que ayudo a deportistas a ganar flexibilidad sin lastimarse.');
  const { data } = useQuery({ queryKey: ['sobre-mi'], queryFn: obtenerSobreMiRequest, staleTime: 5 * 60 * 1000 });
  const fotos = data?.fotosBiografia.length ? data.fotosBiografia.map((f) => f.imagenUrl) : [FOTO_BIOGRAFIA_POR_DEFECTO];
  const momentos = data?.momentos ?? [];

  return (
    <main className="pb-6 pt-[92px] text-[#161616] lg:pt-[100px]">
      {/* Celular: título, foto y texto, en ese orden. Computadora: la foto a la izquierda y el título arriba del texto. */}
      <section aria-labelledby="titulo-sobre-mi" className={`${contenedor} grid items-start gap-y-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-18 lg:gap-y-0`}>
        <h1 id="titulo-sobre-mi" className="font-principal font-bold uppercase leading-none tracking-tight text-[clamp(3.6rem,8vw,8rem)] lg:col-start-2 lg:row-start-1">
          Sobre mí
          <span className="ml-3 inline-block -rotate-[4deg] align-top font-cursiva normal-case tracking-normal text-[#5d5a52] text-[0.42em] md:ml-4">hola, soy Cande</span>
        </h1>

        <ScrollReveal direction="up" className="relative max-w-[440px] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-24 lg:max-w-none">
          <CarruselBiografia fotos={fotos} />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-5 left-6 -rotate-6 font-cursiva text-[52px] leading-none text-white [text-shadow:0_2px_14px_rgba(0,0,0,.35)] md:text-[64px]">Cande</span>
        </ScrollReveal>

        <div className="lg:col-start-2 lg:row-start-2">
          <p className="max-w-[24ch] lg:mt-7 font-principal text-[clamp(1.5rem,2.2vw,2rem)] font-bold uppercase leading-[1.25]">
            Hace más de 8 años que ayudo a deportistas a{' '}
            <mark className="bg-transparent bg-[linear-gradient(transparent_58%,#d7f250_58%)] px-[.1em] text-inherit">ganar flexibilidad</mark> sin lastimarse
          </p>
          <p className="mt-4.5 max-w-[58ch] text-[17px] leading-[1.75] text-[#3d3b35]">
            Tengo 27 años, soy profesora de educación física y acróbata. Trabajo con patinadoras, bailarinas, gimnastas y corredores para que ganen rango de movimiento, rindan más en su disciplina y prevengan lesiones. También entreno a chicas y chicos desde los primeros pasos.
          </p>
          <p className="mt-4.5 max-w-[58ch] text-[17px] leading-[1.75] text-[#3d3b35]">
            Armé Flex Studio para que puedas entrenar conmigo desde tu casa: cada entrenamiento está en video, con los ejercicios explicados paso a paso, y lo hacés a tu ritmo.
          </p>

          <ul className="mt-7.5 grid gap-x-7 gap-y-3.5 border-t border-[#e3e1d9] pt-6.5 sm:grid-cols-2">
            {DATOS.map(({ icono: Icono, texto }) => (
              <li key={texto} className="flex items-center gap-3 text-[15px] font-bold">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#d7f250]"><Icono size={20} aria-hidden="true" /></span>
                {texto}
              </li>
            ))}
          </ul>

          <div className="mt-7">
            <p className="mb-2.5 font-cursiva text-[22px] text-[#5d5a52]">entreno a</p>
            <ul className="flex flex-wrap gap-2">
              {DISCIPLINAS.map((d) => (
                <li key={d} className="rounded-full border-[1.5px] border-[#161616] px-3.5 py-1.5 font-principal text-sm font-medium uppercase tracking-wide">{d}</li>
              ))}
            </ul>
          </div>

          <div className="mt-8.5 flex flex-wrap gap-3">
            <Link to="/#clases" className={`${claseBoton} bg-[#d7f250] hover:bg-[#161616] hover:text-white`}>
              Ver las clases <ArrowRight size={20} />
            </Link>
            <Link to="/#consulta" className={`${claseBoton} shadow-[inset_0_0_0_2px_#161616] hover:bg-[#161616] hover:text-white`}>
              Escribime
            </Link>
          </div>
        </div>
      </section>

      {/* Galería: solo aparece cuando Cande cargó fotos */}
      {momentos.length > 0 && (
        <section aria-labelledby="titulo-momentos" className={`${contenedor} pt-20 md:pt-28`}>
          <ScrollReveal direction="up">
            <TituloSeccion id="titulo-momentos" cursiva="dentro y fuera de clase">Momentos</TituloSeccion>
            <p className="mt-3.5 max-w-[56ch] leading-[1.7] text-[#5d5a52]">
              Elegí un # para ver cada parte de mi día a día. Tocá cualquier foto para verla en grande.
            </p>
          </ScrollReveal>
          <GaleriaMomentos fotos={momentos} />
        </section>
      )}

      <section aria-label="Frase de Cande" className="relative mt-24 overflow-hidden bg-[#161616] py-20 text-white md:mt-32 md:py-21">
        <div className={`${contenedor} relative z-10 flex flex-col items-start gap-10 md:flex-row md:items-end md:justify-between`}>
          <h2 className="font-principal text-[clamp(2.8rem,6vw,6rem)] font-bold uppercase leading-none tracking-tight">
            La flexibilidad<br />no se fuerza,{' '}
            <span className="inline-block -rotate-3 font-cursiva normal-case tracking-normal text-[#d7f250] text-[1.1em]">se entrena.</span>
          </h2>
          <Link to="/#clases" className={`${claseBoton} shrink-0 bg-[#d7f250] text-[#161616] hover:bg-white`}>
            Ver las clases <ArrowRight size={20} />
          </Link>
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute left-5 bottom-3 md:left-auto md:right-10 md:bottom-0 whitespace-nowrap font-cursiva leading-none text-transparent [-webkit-text-stroke:2px_#262626] text-[clamp(4.5rem,17vw,14rem)]">
          flexstudio
        </span>
      </section>
    </main>
  );
};
