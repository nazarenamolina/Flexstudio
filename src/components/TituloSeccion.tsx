import { type ReactNode } from 'react';

/** Ancho y márgenes de las secciones públicas (home y página de clase). */
export const contenedorPublico = 'mx-auto w-full max-w-[1280px] px-5 md:px-7';

const TAMANO = {
  grande: 'text-[clamp(3.6rem,8vw,8rem)]',
  // En celulares chicos baja un poco para que entren palabras largas como "Entrenamientos".
  mediano: 'text-[clamp(2.4rem,12.5vw,3rem)] sm:text-[clamp(3rem,6vw,6rem)]',
} as const;

interface Props {
  children: ReactNode;
  cursiva?: string;
  tamano?: keyof typeof TAMANO;
  id?: string;
}

/** Título de sección: grande en Oswald, con un agregado escrito a mano al costado. */
export const TituloSeccion = ({ children, cursiva, tamano = 'grande', id }: Props) => (
  <h2 id={id} className={`font-principal font-bold uppercase leading-none tracking-tight text-[#161616] ${TAMANO[tamano]}`}>
    {children}
    {cursiva && (
      <span className="ml-3 md:ml-4 inline-block -rotate-[4deg] align-top font-cursiva normal-case tracking-normal text-[#5d5a52] text-[0.42em]">{cursiva}</span>
    )}
  </h2>
);
