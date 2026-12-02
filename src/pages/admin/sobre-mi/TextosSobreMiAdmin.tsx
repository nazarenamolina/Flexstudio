import { useEffect, useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, ChevronDown, Eye, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  guardarTextosSobreMiRequest, partirResaltado, ICONOS_SOBRE_MI, LIMITES_TEXTOS, MAXIMO_DATOS, MAXIMO_DISCIPLINAS, MAXIMO_PARRAFOS,
  type SobreMi, type TextosSobreMi,
} from '../../../api/sobreMi';
import { ICONO_SOBRE_MI } from '../../../components/iconosSobreMi';
import { campoAdmin } from '../../../estilosAdmin';
import { VistaPreviaSobreMi, type GrupoTextos } from './VistaPreviaSobreMi';

interface Props {
  /** Los textos guardados. */
  textos: TextosSobreMi;
  foto: string;
  momentos: string[];
}

type CampoSimple = Exclude<keyof TextosSobreMi, 'parrafos' | 'datos' | 'disciplinas'>;
const LIMITE: Record<CampoSimple, number> = {
  titulo: LIMITES_TEXTOS.titulo, tituloCursiva: LIMITES_TEXTOS.tituloCursiva, firma: LIMITES_TEXTOS.firma,
  titular: LIMITES_TEXTOS.titular, resaltado: LIMITES_TEXTOS.resaltado, entrenoA: LIMITES_TEXTOS.entrenoA,
  boton1: LIMITES_TEXTOS.boton, boton2: LIMITES_TEXTOS.boton, momentosTitulo: LIMITES_TEXTOS.momentosTitulo,
  momentosCursiva: LIMITES_TEXTOS.momentosCursiva, momentosTexto: LIMITES_TEXTOS.momentosTexto, cierre: LIMITES_TEXTOS.cierre,
  cierreCursiva: LIMITES_TEXTOS.cierreCursiva, cierreBoton: LIMITES_TEXTOS.boton, descripcion: LIMITES_TEXTOS.descripcion,
};
// Campos que pueden quedar vacíos (el resto, el back los rechaza vacíos).
const OPCIONALES: CampoSimple[] = ['resaltado'];

const claseIcono = 'grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 text-gray-300 transition-colors hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none cursor-pointer';

const Contador = ({ valor, max }: { valor: string; max: number }) => (
  <small className={`font-normal tabular-nums ${valor.length > max * 0.9 ? 'text-amber-400' : 'text-gray-500'}`}>{valor.length}/{max}</small>
);

const Grupo = ({ id, titulo, descripcion, abierto, onFoco, children }: {
  id: GrupoTextos; titulo: string; descripcion: string; abierto?: boolean; onFoco: (g: GrupoTextos) => void; children: ReactNode;
}) => (
  <details open={abierto} onFocus={() => onFoco(id)} className="group mb-3 overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/60">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
      <span>
        <span className="block font-principal text-lg font-black text-white">{titulo}</span>
        <span className="block text-xs text-gray-500">{descripcion}</span>
      </span>
      <ChevronDown size={18} className="shrink-0 text-gray-400 transition-transform group-open:rotate-180" />
    </summary>
    <div className="grid gap-4 px-5 pb-5">{children}</div>
  </details>
);

/**
 * Pestaña "Textos" del admin de Sobre mí: todos los textos de la página, con vista previa en vivo.
 * Se guardan juntos con un solo botón; mientras haya cambios sin guardar, se avisa antes de salir.
 */
export const TextosSobreMiAdmin = ({ textos, foto, momentos }: Props) => {
  const queryClient = useQueryClient();
  const [t, setT] = useState<TextosSobreMi>(textos);
  const [activo, setActivo] = useState<GrupoTextos | null>(null);
  const [menuIcono, setMenuIcono] = useState<number | null>(null);
  const [nuevaDisciplina, setNuevaDisciplina] = useState('');
  const [vistaAbierta, setVistaAbierta] = useState(false);
  const cambios = JSON.stringify(t) !== JSON.stringify(textos);

  // Si se va de la página con cambios sin guardar, el navegador pregunta.
  useEffect(() => {
    if (!cambios) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [cambios]);

  const guardar = useMutation({
    mutationFn: guardarTextosSobreMiRequest,
    onSuccess: (guardados) => {
      queryClient.setQueryData<SobreMi>(['sobre-mi'], (d) => d && { ...d, textos: guardados });
      setT(guardados);
      toast.success('Textos guardados');
    },
    onError: (error) => toast.error(typeof error === 'string' ? error : 'No se pudieron guardar los textos', { duration: 7000 }),
  });

  const poner = <K extends keyof TextosSobreMi>(clave: K, valor: TextosSobreMi[K]) => setT((x) => ({ ...x, [clave]: valor }));
  const mover = <T,>(lista: T[], i: number, d: -1 | 1) => { const l = [...lista]; [l[i], l[i + d]] = [l[i + d], l[i]]; return l; };

  const vacios = (Object.keys(LIMITE) as CampoSimple[]).filter((k) => !OPCIONALES.includes(k) && !t[k].trim());
  const parrafosValidos = t.parrafos.some((p) => p.trim());
  const datosVacios = t.datos.some((d) => !d.texto.trim());
  const resaltadoOk = !t.resaltado.trim() || !!partirResaltado(t.titular, t.resaltado).resaltado;
  const sePuedeGuardar = cambios && !vacios.length && parrafosValidos && !datosVacios && !guardar.isPending;

  const campo = (clave: CampoSimple, etiqueta: string, opciones: { area?: boolean; filas?: number; ayuda?: ReactNode } = {}) => {
    const vacio = !OPCIONALES.includes(clave) && !t[clave].trim();
    const props = {
      id: `texto-${clave}`, value: t[clave], maxLength: LIMITE[clave], 'aria-invalid': vacio,
      onChange: (e: { target: { value: string } }) => poner(clave, e.target.value),
      className: `${campoAdmin} ${vacio ? '!border-red-500/60' : ''}`,
    };
    return (
      <div>
        <label htmlFor={props.id} className="mb-1.5 flex justify-between gap-2 text-xs font-bold text-gray-300">{etiqueta}<Contador valor={t[clave]} max={LIMITE[clave]} /></label>
        {opciones.area ? <textarea {...props} rows={opciones.filas ?? 3} className={`${props.className} resize-y leading-relaxed`} /> : <input type="text" {...props} />}
        {vacio ? <p className="mt-1.5 text-xs text-red-400">No puede quedar vacío.</p> : opciones.ayuda}
      </div>
    );
  };

  const agregarDisciplina = () => {
    const d = nuevaDisciplina.trim();
    if (!d || t.disciplinas.length >= MAXIMO_DISCIPLINAS) return;
    if (t.disciplinas.some((x) => x.toLowerCase() === d.toLowerCase())) { toast.error('Esa disciplina ya está.'); return; }
    poner('disciplinas', [...t.disciplinas, d]);
    setNuevaDisciplina('');
  };

  return (
    <div className="grid items-start gap-5 pb-24 lg:grid-cols-2">
      {/* Formulario */}
      <div>
        <Grupo id="arriba" titulo="Arriba de todo" descripcion="Título, frase en cursiva y firma de la foto" onFoco={setActivo}>
          <div className="grid gap-3 sm:grid-cols-2">{campo('titulo', 'Título')}{campo('tituloCursiva', 'Frase en cursiva')}</div>
          {campo('firma', 'Firma sobre la foto')}
        </Grupo>

        <Grupo id="bio" titulo="Biografía" descripcion="Titular, párrafos, datos, disciplinas y botones" abierto onFoco={setActivo}>
          {campo('titular', 'Titular grande', { area: true, filas: 2 })}
          {campo('resaltado', 'Palabras resaltadas en lima', {
            ayuda: <p className={`mt-1.5 text-xs ${resaltadoOk ? 'text-gray-500' : 'text-amber-400'}`}>
              {resaltadoOk ? 'Tienen que estar escritas igual que en el titular. Si lo dejás vacío, no se resalta nada.' : 'Estas palabras no están en el titular: no se va a resaltar nada.'}
            </p>,
          })}

          <div>
            <p className="mb-1.5 flex justify-between text-xs font-bold text-gray-300">Párrafos<small className="font-normal text-gray-500">{t.parrafos.length} de {MAXIMO_PARRAFOS}</small></p>
            <ol className="grid gap-2">
              {t.parrafos.map((p, i) => (
                <li key={i} className="flex items-start gap-2">
                  <textarea value={p} rows={4} maxLength={LIMITES_TEXTOS.parrafo} aria-label={`Párrafo ${i + 1}`}
                    onChange={(e) => poner('parrafos', t.parrafos.map((x, j) => (j === i ? e.target.value : x)))}
                    className={`${campoAdmin} resize-y leading-relaxed`} />
                  <div className="flex flex-col gap-1">
                    <button type="button" onClick={() => poner('parrafos', mover(t.parrafos, i, -1))} disabled={i === 0} aria-label={`Subir el párrafo ${i + 1}`} className={claseIcono}><ArrowUp size={15} /></button>
                    <button type="button" onClick={() => poner('parrafos', mover(t.parrafos, i, 1))} disabled={i === t.parrafos.length - 1} aria-label={`Bajar el párrafo ${i + 1}`} className={claseIcono}><ArrowDown size={15} /></button>
                    <button type="button" onClick={() => poner('parrafos', t.parrafos.filter((_, j) => j !== i))} disabled={t.parrafos.length === 1} aria-label={`Quitar el párrafo ${i + 1}`} className={`${claseIcono} hover:!bg-red-500 hover:text-white`}><Trash2 size={15} /></button>
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => poner('parrafos', [...t.parrafos, ''])} disabled={t.parrafos.length >= MAXIMO_PARRAFOS}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/20 py-2.5 text-xs font-bold text-gray-300 transition-colors hover:border-[#d7f250] hover:text-[#d7f250] disabled:opacity-35 disabled:pointer-events-none cursor-pointer">
              <Plus size={14} /> Agregar párrafo
            </button>
          </div>

          <div>
            <p className="mb-1.5 flex justify-between text-xs font-bold text-gray-300">Datos con ícono<small className="font-normal text-gray-500">{t.datos.length} de {MAXIMO_DATOS}</small></p>
            <ol className="grid gap-2">
              {t.datos.map((d, i) => {
                const Icono = (ICONO_SOBRE_MI[d.icono] ?? ICONO_SOBRE_MI.estrella).icono;
                return (
                  <li key={i} className="flex items-center gap-2">
                    <div className="relative">
                      <button type="button" onClick={() => setMenuIcono(menuIcono === i ? null : i)} aria-label={`Cambiar el ícono del dato ${i + 1}`} aria-expanded={menuIcono === i}
                        className="grid h-11 w-11 place-items-center rounded-xl bg-[#d7f250] text-[#131313] cursor-pointer"><Icono size={20} /></button>
                      {menuIcono === i && (
                        <>
                          <button type="button" aria-label="Cerrar" onClick={() => setMenuIcono(null)} className="fixed inset-0 z-10 cursor-default" />
                          <div className="absolute left-0 top-12 z-20 grid grid-cols-5 gap-1 rounded-2xl border border-white/10 bg-[#1c1c1f] p-2 shadow-2xl">
                            {ICONOS_SOBRE_MI.map((k) => {
                              const { icono: I, nombre } = ICONO_SOBRE_MI[k];
                              return (
                                <button key={k} type="button" title={nombre} aria-label={nombre} aria-pressed={k === d.icono}
                                  onClick={() => { poner('datos', t.datos.map((x, j) => (j === i ? { ...x, icono: k } : x))); setMenuIcono(null); }}
                                  className={`grid h-9 w-9 place-items-center rounded-lg transition-colors cursor-pointer ${k === d.icono ? 'bg-[#d7f250] text-[#131313]' : 'bg-white/5 text-gray-200 hover:bg-[#d7f250] hover:text-[#131313]'}`}><I size={18} /></button>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                    <input type="text" value={d.texto} maxLength={LIMITES_TEXTOS.dato} aria-label={`Dato ${i + 1}`} aria-invalid={!d.texto.trim()}
                      onChange={(e) => poner('datos', t.datos.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))}
                      className={`${campoAdmin} min-w-0 ${!d.texto.trim() ? '!border-red-500/60' : ''}`} />
                    <button type="button" onClick={() => poner('datos', mover(t.datos, i, -1))} disabled={i === 0} aria-label={`Subir el dato ${i + 1}`} className={claseIcono}><ArrowUp size={15} /></button>
                    <button type="button" onClick={() => poner('datos', t.datos.filter((_, j) => j !== i))} aria-label={`Quitar el dato ${i + 1}`} className={`${claseIcono} hover:!bg-red-500 hover:text-white`}><Trash2 size={15} /></button>
                  </li>
                );
              })}
            </ol>
            {datosVacios && <p className="mt-1.5 text-xs text-red-400">Completá o quitá los datos vacíos.</p>}
            <button type="button" onClick={() => poner('datos', [...t.datos, { icono: 'estrella', texto: '' }])} disabled={t.datos.length >= MAXIMO_DATOS}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/20 py-2.5 text-xs font-bold text-gray-300 transition-colors hover:border-[#d7f250] hover:text-[#d7f250] disabled:opacity-35 disabled:pointer-events-none cursor-pointer">
              <Plus size={14} /> Agregar dato
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">{campo('entrenoA', 'Rótulo de las disciplinas')}</div>
          <div>
            <label htmlFor="nueva-disciplina" className="mb-1.5 flex justify-between text-xs font-bold text-gray-300">Disciplinas<small className="font-normal text-gray-500">{t.disciplinas.length} de {MAXIMO_DISCIPLINAS}</small></label>
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/[0.06] bg-[#232323] p-2 focus-within:border-[#d7f250]/60">
              {t.disciplinas.map((d, i) => (
                <span key={d} className="inline-flex items-center gap-1 rounded-full border border-white/25 py-1 pl-3 pr-1 text-xs font-bold uppercase text-white">
                  {d}
                  <button type="button" onClick={() => poner('disciplinas', t.disciplinas.filter((_, j) => j !== i))} aria-label={`Quitar ${d}`} className="grid h-5 w-5 place-items-center rounded-full text-gray-400 hover:bg-white/10 hover:text-white cursor-pointer"><X size={12} /></button>
                </span>
              ))}
              <input id="nueva-disciplina" type="text" value={nuevaDisciplina} maxLength={LIMITES_TEXTOS.disciplina} disabled={t.disciplinas.length >= MAXIMO_DISCIPLINAS}
                placeholder="Escribí y apretá Enter" onChange={(e) => setNuevaDisciplina(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregarDisciplina(); } }}
                onBlur={agregarDisciplina}
                className="min-w-[140px] flex-1 bg-transparent px-1.5 py-1 text-sm text-white placeholder-gray-500 outline-none" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">{campo('boton1', 'Botón principal')}{campo('boton2', 'Botón secundario')}</div>
        </Grupo>

        <Grupo id="momentos" titulo="Momentos" descripcion="Título y texto de la galería" onFoco={setActivo}>
          <div className="grid gap-3 sm:grid-cols-2">{campo('momentosTitulo', 'Título')}{campo('momentosCursiva', 'Frase en cursiva')}</div>
          {campo('momentosTexto', 'Texto de introducción', { area: true, filas: 2 })}
        </Grupo>

        <Grupo id="cierre" titulo="Cierre" descripcion="La frase de la franja negra" onFoco={setActivo}>
          <div className="grid gap-3 sm:grid-cols-2">
            {campo('cierre', 'Frase', { area: true, filas: 2, ayuda: <p className="mt-1.5 text-xs text-gray-500">Con Enter cortás la línea.</p> })}
            {campo('cierreCursiva', 'Final en cursiva lima')}
          </div>
          {campo('cierreBoton', 'Texto del botón')}
        </Grupo>

        <Grupo id="google" titulo="Para Google" descripcion="Cómo aparece la página en los buscadores" onFoco={setActivo}>
          {campo('descripcion', 'Descripción', { area: true, filas: 3, ayuda: <p className="mt-1.5 text-xs text-gray-500">Es el texto gris debajo del título en los resultados de Google. Conviene entre 120 y 160 letras.</p> })}
        </Grupo>
      </div>

      {/* Vista previa: al costado en computadora, en pantalla completa en celular */}
      <aside aria-label="Vista previa"
        className={`${vistaAbierta ? 'fixed inset-0 z-50 overflow-y-auto' : 'hidden'} lg:sticky lg:top-6 lg:z-auto lg:block lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:rounded-2xl`}>
        <div className="sticky top-0 z-10 flex items-center justify-between bg-[#161616] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">
          <span>Vista previa · celular</span>
          <button type="button" onClick={() => setVistaAbierta(false)} aria-label="Cerrar la vista previa" className="text-white lg:hidden cursor-pointer"><X size={18} /></button>
        </div>
        <VistaPreviaSobreMi textos={t} foto={foto} momentos={momentos} activo={activo} />
      </aside>

      {/* Barra para guardar: fija abajo, centrada en el espacio que deja el menú lateral */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 md:pl-32">
        <div className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-1 rounded-full border border-white/10 bg-[#1c1c1f] py-1.5 pl-4 pr-1.5 shadow-2xl sm:w-auto sm:max-w-none sm:gap-3">
          <span className="hidden items-center gap-2 whitespace-nowrap text-sm text-gray-200 sm:flex">
            <span className={`h-2 w-2 rounded-full ${cambios ? 'bg-amber-400' : 'bg-green-400'}`} />
            {cambios ? 'Cambios sin guardar' : 'Todo guardado'}
          </span>
          <button type="button" onClick={() => setVistaAbierta(true)} className="flex items-center gap-1.5 px-1.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-gray-400 hover:text-white lg:hidden cursor-pointer">
            <Eye size={15} /> Vista previa
          </button>
          <button type="button" onClick={() => setT(textos)} disabled={!cambios || guardar.isPending}
            className="px-1.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-gray-400 hover:text-white disabled:opacity-40 disabled:pointer-events-none cursor-pointer">Descartar</button>
          <button type="button" onClick={() => guardar.mutate(t)} disabled={!sePuedeGuardar}
            className="flex items-center gap-2 rounded-full bg-[#d7f250] px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-[#131313] transition-colors hover:bg-[#c4dd46] disabled:opacity-40 disabled:pointer-events-none sm:px-5 cursor-pointer">
            {guardar.isPending && <Loader2 size={14} className="animate-spin" />} Guardar<span className="hidden sm:inline"> cambios</span>
          </button>
        </div>
      </div>
    </div>
  );
};
