import { Instagram } from 'react-bootstrap-icons';
import { useQuery } from '@tanstack/react-query';
import { obtenerFotosInstagramRequest } from '../api/instagram';
import { acomodarMosaico, fotosDelMosaico, imagenFoto } from '../mosaicoInstagram';

const INSTAGRAM = 'https://www.instagram.com/flex_studioc';

/** Primera línea del texto de la publicación, corta, para el lector de pantalla. */
const descripcion = (texto: string | null, numero: number) =>
  texto?.trim() ? `${texto.trim().split('\n')[0].slice(0, 60)}: ver en Instagram` : `Foto ${numero} de clases: ver en Instagram`;

/**
 * Mosaico "En clase": las publicaciones que Cande eligió en el panel (copiadas a Cloudinary), o las
 * de muestra mientras no elija ninguna. Cada foto va al lugar donde mejor entra según su forma
 * (mosaicoInstagram.ts). Cada foto abre su publicación; la tarjeta final, el perfil.
 */
export const GaleriaInicio = () => {
  const { data } = useQuery({ queryKey: ['instagram', 'fotos'], queryFn: obtenerFotosInstagramRequest, staleTime: 10 * 60 * 1000 });
  const fotos = fotosDelMosaico(data ?? []);
  const { conAlta, lugares } = acomodarMosaico(fotos);

  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 auto-rows-[135px] sm:auto-rows-[170px] md:auto-rows-[230px] gap-2.5 ${conAlta ? 'mosaico-con-alta' : 'mosaico-sin-alta'}`}>
      {lugares.map(({ foto, lugar }) => {
        const imagen = imagenFoto(foto, lugar);
        return (
        <a
          key={foto.id}
          href={foto.enlace}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={descripcion(foto.texto, fotos.indexOf(foto) + 1)}
          className="group relative overflow-hidden rounded-[22px] bg-[#555] transition-transform duration-300 hover:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#d7f250]"
          style={{ gridArea: lugar }}
        >
          <img src={imagen.src} style={imagen.style} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          <span className="absolute left-3.5 bottom-3.5 flex items-center gap-2 rounded-full bg-[#FDFDF8] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#161616] opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0">
            <Instagram size={14} /> Ver en Instagram
          </span>
        </a>
        );
      })}
      <a
        href={INSTAGRAM}
        target="_blank"
        rel="noopener noreferrer"
        style={{ gridArea: 'ig' }}
        className="@container flex min-w-0 flex-col justify-between rounded-[22px] bg-[#d7f250] p-4 sm:p-6 text-[#161616] transition-colors duration-300 hover:bg-[#161616] hover:text-[#d7f250] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#161616]/30"
      >
        <Instagram size={28} className="sm:size-8" />
        {/* El tamaño sigue al ancho de la tarjeta, así "Instagram" entra en la tarjeta chica del celular. */}
        <span>
          <span className="block font-cursiva text-[min(15cqi,30px)]">seguime en</span>
          <span className="block font-principal text-[min(20cqi,46px)] font-bold uppercase leading-[0.9]">Instagram ↗</span>
        </span>
      </a>
    </div>
  );
};
