import { useState } from 'react';
import { partesDelTitulo } from '../titulos';

interface Props {
  /** Título guardado: "Parte en cursiva | Parte destacada" (ver titulos.ts). */
  value: string;
  onChange: (titulo: string) => void;
  error?: string;
  labelClass: string;
  inputClass: string;
  idBase?: string;
}

// El separador lo arma la página: quien escribe no lo ve ni lo tiene que tipear.
const sinSeparador = (texto: string) => texto.replace(/\|/g, '');
// Sin parte en cursiva se guarda "| Destacada": sin la barra, la página partiría el título a la mitad.
const unir = (cursiva: string, destacada: string) => {
  const a = cursiva.trim();
  const b = destacada.trim();
  if (!b) return a;
  return a ? `${a} | ${b}` : `| ${b}`;
};

/**
 * El título de una clase en dos campos: la parte en cursiva y la parte destacada. Se guarda igual que
 * antes ("Clases para | Gimnastas"), así que el resto del sitio no cambia. Una vista previa muestra
 * cómo queda el encabezado de la página de la clase.
 */
export const CamposTitulo = ({ value, onChange, error, labelClass, inputClass, idBase = 'titulo' }: Props) => {
  const [partes, setPartes] = useState(() => partesDelTitulo(value ?? ''));
  const [valorAnterior, setValorAnterior] = useState(value);

  // Si el título cambia desde afuera (al cargar la categoría o al descartar cambios), se vuelve a separar.
  // Lo que escribe la persona vuelve igual por `value` y no se toca (si no, se perderían los espacios al tipear).
  if (value !== valorAnterior) {
    setValorAnterior(value);
    if (unir(partes.cursiva, partes.destacada) !== (value ?? '').trim()) setPartes(partesDelTitulo(value ?? ''));
  }

  const cambiar = (campo: 'cursiva' | 'destacada', texto: string) => {
    const nuevas = { ...partes, [campo]: sinSeparador(texto) };
    setPartes(nuevas);
    onChange(unir(nuevas.cursiva, nuevas.destacada));
  };

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${idBase}-cursiva`} className={labelClass}>Título: parte en cursiva</label>
          <input
            id={`${idBase}-cursiva`}
            type="text"
            maxLength={120}
            value={partes.cursiva}
            onChange={(e) => cambiar('cursiva', e.target.value)}
            placeholder="Ej: Flexibilidad para"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`${idBase}-destacada`} className={labelClass}>Título: parte destacada *</label>
          <input
            id={`${idBase}-destacada`}
            type="text"
            maxLength={120}
            value={partes.destacada}
            onChange={(e) => cambiar('destacada', e.target.value)}
            placeholder="Ej: Patinadoras"
            aria-invalid={!!error}
            className={inputClass}
          />
        </div>
      </div>
      {error && <p role="alert" className="text-red-500 text-xs mt-1">{error}</p>}

      {/* Vista previa con la misma letra y colores que el encabezado de la clase. */}
      <div className="mt-3 rounded-xl border border-white/5 bg-[#0f0f0f] px-4 py-3" aria-label="Vista previa del encabezado">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">Así se ve en la página de la clase</p>
        {partes.cursiva.trim() || partes.destacada.trim() ? (
          <p className="flex flex-wrap items-baseline gap-x-3 leading-none">
            {partes.cursiva.trim() && <span className="font-cursiva text-2xl font-semibold text-white">{partes.cursiva.trim()}</span>}
            {partes.destacada.trim() && <span className="font-principal text-3xl font-bold uppercase tracking-tight text-neon-pink">{partes.destacada.trim()}</span>}
          </p>
        ) : (
          <p className="text-sm text-gray-600">Escribí el título para verlo.</p>
        )}
      </div>
    </div>
  );
};
