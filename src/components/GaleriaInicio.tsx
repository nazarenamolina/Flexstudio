import { Instagram } from 'react-bootstrap-icons';

const INSTAGRAM = 'https://www.instagram.com/flex_studioc';
const CLOUDINARY = 'https://res.cloudinary.com/dmp7mcwie/image/upload/f_auto,q_auto,';

/**
 * Fotos de ejemplo mientras se decide cómo se van a cargar (a mano desde el panel o desde la
 * API de Instagram). Cuando esté esa sección, estas fotos salen del back en vez de esta lista.
 * La primera es la grande del mosaico y la tercera la alta.
 */
const FOTOS: { recorte: string; forma?: 'grande' | 'alta' }[] = [
  { recorte: 'c_fill,w_900,h_900,g_auto/v1791730474/bio-cande_fjzalb.webp', forma: 'grande' },
  { recorte: 'c_fill,w_500,h_500,g_west/v1774312483/Banner_jntyks.png' },
  { recorte: 'c_fill,w_500,h_1000,g_east/v1774312494/QuienSoy_ssu4xv.png', forma: 'alta' },
  { recorte: 'c_fill,w_500,h_500,g_face/v1791730474/bio-cande_fjzalb.webp' },
  { recorte: 'c_fill,w_500,h_500,g_east/v1774312483/Banner_jntyks.png' },
  { recorte: 'c_fill,w_500,h_500,g_south/v1791730474/bio-cande_fjzalb.webp' },
];

const FORMA = {
  grande: 'col-span-2 row-span-2',
  alta: 'row-span-2',
} as const;

/** Mosaico "En clase": cada foto y la tarjeta final abren el Instagram de Flex Studio. */
export const GaleriaInicio = () => (
  <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[135px] sm:auto-rows-[170px] md:auto-rows-[230px] gap-2.5">
    {FOTOS.map(({ recorte, forma }, i) => (
      <a
        key={recorte}
        href={INSTAGRAM}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Foto ${i + 1} de clases: ver en Instagram`}
        className={`group relative overflow-hidden rounded-[22px] bg-[#555] bg-cover bg-center transition-transform duration-300 hover:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#d7f250] ${forma ? FORMA[forma] : ''}`}
        style={{ backgroundImage: `url(${CLOUDINARY}${recorte})` }}
      >
        <span className="absolute left-3.5 bottom-3.5 flex items-center gap-2 rounded-full bg-[#FDFDF8] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#161616] opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0">
          <Instagram size={14} /> Ver en Instagram
        </span>
      </a>
    ))}
    <a
      href={INSTAGRAM}
      target="_blank"
      rel="noopener noreferrer"
      className="col-span-2 flex flex-col justify-between rounded-[22px] bg-[#d7f250] p-6 text-[#161616] transition-colors duration-300 hover:bg-[#161616] hover:text-[#d7f250] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#161616]/30"
    >
      <Instagram size={32} />
      <span>
        <span className="block font-cursiva text-3xl">seguime en</span>
        <span className="block font-principal text-4xl md:text-[46px] font-bold uppercase leading-[0.9]">Instagram ↗</span>
      </span>
    </a>
  </div>
);
