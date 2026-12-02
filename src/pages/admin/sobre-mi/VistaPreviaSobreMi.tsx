import { ArrowRight } from 'lucide-react';
import { partirResaltado, type TextosSobreMi } from '../../../api/sobreMi';
import { ICONO_SOBRE_MI } from '../../../components/iconosSobreMi';
import { recortarCloudinary } from '../../../imagenes';

export type GrupoTextos = 'arriba' | 'bio' | 'momentos' | 'cierre' | 'google';

interface Props {
  textos: TextosSobreMi;
  foto: string;
  momentos: string[];
  /** Bloque que se está editando: se marca en la vista previa. */
  activo: GrupoTextos | null;
}

/**
 * Versión compacta de la página Sobre mí como se ve en el celular, para revisar los textos antes de
 * guardarlos. Usa las mismas fuentes y colores que la página.
 */
export const VistaPreviaSobreMi = ({ textos: t, foto, momentos, activo }: Props) => {
  const marca = (g: GrupoTextos) => (activo === g ? 'rounded outline-2 outline-dashed outline-offset-4 outline-[#8aa21a]' : '');
  const titular = partirResaltado(t.titular, t.resaltado);

  return (
    <div className="bg-[#FDFDF8] px-5 pb-0 pt-6 text-[#161616]">
      <h2 className={`font-principal text-[54px] font-bold uppercase leading-none tracking-tight ${marca('arriba')}`}>
        {t.titulo}
        <span className="ml-2 inline-block -rotate-[4deg] align-top font-cursiva text-[22px] normal-case tracking-normal text-[#5d5a52]">{t.tituloCursiva}</span>
      </h2>
      <div className={`relative mt-4 aspect-[4/5] max-w-[260px] overflow-hidden rounded-[20px] bg-[#555] ${marca('arriba')}`}>
        <img src={recortarCloudinary(foto, 520, '4:5')} alt="" className="h-full w-full object-cover" />
        <span className="absolute bottom-3 left-4 -rotate-6 font-cursiva text-[40px] leading-none text-white [text-shadow:0_2px_14px_rgba(0,0,0,.35)]">{t.firma}</span>
      </div>

      <div className={`mt-5 ${marca('bio')}`}>
        <p className="max-w-[24ch] font-principal text-[21px] font-bold uppercase leading-[1.25]">
          {titular.antes}
          {titular.resaltado && <mark className="bg-transparent bg-[linear-gradient(transparent_58%,#d7f250_58%)] px-[.1em] text-inherit">{titular.resaltado}</mark>}
          {titular.despues}
        </p>
        {t.parrafos.map((p, i) => <p key={i} className="mt-3 text-sm leading-[1.7] text-[#3d3b35]">{p}</p>)}
        {t.datos.length > 0 && (
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[#e3e1d9] pt-4">
            {t.datos.map(({ icono, texto }, i) => {
              const Icono = (ICONO_SOBRE_MI[icono] ?? ICONO_SOBRE_MI.estrella).icono;
              return (
                <li key={i} className="flex items-center gap-2 text-[12.5px] font-bold">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[#d7f250]"><Icono size={16} /></span>{texto}
                </li>
              );
            })}
          </ul>
        )}
        {t.disciplinas.length > 0 && (
          <div className="mt-5">
            <p className="mb-1.5 font-cursiva text-lg text-[#5d5a52]">{t.entrenoA}</p>
            <ul className="flex flex-wrap gap-1.5">
              {t.disciplinas.map((d) => <li key={d} className="rounded-full border-[1.5px] border-[#161616] px-3 py-0.5 font-principal text-xs font-medium uppercase">{d}</li>)}
            </ul>
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <span className="flex items-center gap-1.5 rounded-[14px] bg-[#d7f250] px-4 py-2.5 font-principal text-sm font-bold uppercase">{t.boton1} <ArrowRight size={14} /></span>
          <span className="rounded-[14px] px-4 py-2.5 font-principal text-sm font-bold uppercase shadow-[inset_0_0_0_2px_#161616]">{t.boton2}</span>
        </div>
      </div>

      <div className={`mt-10 ${marca('momentos')}`}>
        <h3 className="font-principal text-[40px] font-bold uppercase leading-none">
          {t.momentosTitulo}
          <span className="ml-1.5 inline-block -rotate-[4deg] align-top font-cursiva text-lg normal-case text-[#5d5a52]">{t.momentosCursiva}</span>
        </h3>
        <p className="mt-2 text-[13px] text-[#5d5a52]">{t.momentosTexto}</p>
        <div className="mt-3 grid grid-cols-3 gap-1">
          {(momentos.length ? momentos.slice(0, 6) : Array.from({ length: 6 }, () => '')).map((url, i) => (
            <div key={i} className="aspect-square overflow-hidden rounded-md bg-[#d9d6cc]">
              {url && <img src={recortarCloudinary(url, 200)} alt="" className="h-full w-full object-cover" />}
            </div>
          ))}
        </div>
      </div>

      <div className={`-mx-5 mt-10 bg-[#161616] px-5 py-8 text-white ${marca('cierre')}`}>
        <h3 className="whitespace-pre-line font-principal text-[36px] font-bold uppercase leading-none">
          {t.cierre}{' '}
          <span className="inline-block -rotate-3 font-cursiva text-[1.1em] normal-case text-[#d7f250]">{t.cierreCursiva}</span>
        </h3>
        <span className="mt-5 inline-flex items-center gap-1.5 rounded-[14px] bg-[#d7f250] px-4 py-2.5 font-principal text-sm font-bold uppercase text-[#161616]">{t.cierreBoton} <ArrowRight size={14} /></span>
      </div>

      {/* Cómo aparece en Google */}
      <div className={`-mx-5 bg-white px-5 py-5 font-sans ${marca('google')}`}>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Así aparece en Google</p>
        <p className="text-[11px] text-[#4d5156]">flexstudio.com.ar › sobre-mi</p>
        <p className="text-[17px] leading-snug text-[#1a0dab]">{t.titulo} | Flex Studio</p>
        <p className="mt-0.5 text-[13px] leading-snug text-[#4d5156]">{t.descripcion}</p>
      </div>
    </div>
  );
};
