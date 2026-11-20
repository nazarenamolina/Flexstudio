import { Fragment } from 'react';
import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import { Check, ChevronDown } from 'lucide-react';
import { campoAdmin } from '../estilosAdmin';

export interface OpcionSelect {
  valor: string;
  texto: string;
  /** Opciones con el mismo grupo se muestran juntas bajo ese título. */
  grupo?: string;
}

interface Props {
  id?: string;
  value: string;
  onChange: (valor: string) => void;
  opciones: OpcionSelect[];
  /** Texto cuando no hay nada elegido. */
  placeholder?: string;
  disabled?: boolean;
  invalido?: boolean;
  'aria-label'?: string;
}

/**
 * Desplegable del panel admin con el mismo estilo que los campos (relleno suave, borde verde al usarlo).
 * Reemplaza al <select> del navegador, que se veía distinto en cada sistema. Se maneja con teclado
 * igual que un select: flechas, Enter y Escape.
 */
export const SelectAdmin = ({ id, value, onChange, opciones, placeholder = 'Elegí una opción...', disabled, invalido, ...resto }: Props) => {
  const elegida = opciones.find((o) => o.valor === value);

  return (
    <Listbox value={value} onChange={onChange} disabled={disabled}>
      <ListboxButton
        id={id}
        aria-label={resto['aria-label']}
        aria-invalid={invalido || undefined}
        className={`group ${campoAdmin} relative flex items-center justify-between gap-2 text-left cursor-pointer data-[open]:border-[#d7f250]/60 data-[open]:bg-[#262626] data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed ${invalido ? 'border-red-500/60' : ''}`}
      >
        <span className={`truncate ${elegida ? 'text-white' : 'text-gray-500'}`}>{elegida?.texto ?? placeholder}</span>
        <ChevronDown size={16} className="shrink-0 text-gray-400 transition-transform group-data-[open]:rotate-180" aria-hidden="true" />
      </ListboxButton>

      <ListboxOptions
        anchor={{ to: 'bottom start', gap: 6, padding: 12 }}
        transition
        className="z-[60] min-w-[var(--button-width)] w-max max-w-[min(360px,90vw)] max-h-[min(18rem,var(--anchor-max-height))] overflow-y-auto scrollbar-hide rounded-xl border border-white/10 bg-[#1f1f1f] p-1.5 shadow-2xl focus:outline-none transition duration-100 ease-out data-[closed]:opacity-0 data-[closed]:-translate-y-1"
      >
        {opciones.map((opcion, i) => {
          const nuevoGrupo = opcion.grupo && opcion.grupo !== opciones[i - 1]?.grupo;
          return (
            <Fragment key={opcion.valor || `opcion-${i}`}>
              {nuevoGrupo && (
                <p className={`px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-gray-500 ${i === 0 ? 'pt-1' : 'pt-3'}`}>{opcion.grupo}</p>
              )}
              <ListboxOption
                value={opcion.valor}
                className="group flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-200 cursor-pointer select-none data-[focus]:bg-[#d7f250] data-[focus]:text-[#131313] data-[selected]:font-bold"
              >
                <span className="truncate">{opcion.texto}</span>
                <Check size={15} className="shrink-0 invisible group-data-[selected]:visible" aria-hidden="true" />
              </ListboxOption>
            </Fragment>
          );
        })}
        {opciones.length === 0 && <p className="px-3 py-2.5 text-sm text-gray-500">No hay opciones.</p>}
      </ListboxOptions>
    </Listbox>
  );
};
