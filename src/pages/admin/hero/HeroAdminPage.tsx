import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, GalleryHorizontal, Plus, ArrowRight, Pencil, Trash2, Eye, EyeOff, Loader2, Upload, Images, X, Save } from 'lucide-react';
import {
  obtenerHeroAdminRequest, crearHeroRequest, actualizarHeroRequest, ordenarHeroRequest, eliminarHeroRequest,
  MEDIDAS_HERO, type HeroSlide,
} from '../../../api/hero';
import { HeroSlideVista } from '../../../components/HeroCarrusel';
import { GaleriaModal } from '../../../components/GaleriaModal';
import { ConfirmarEliminarModal } from '../../../components/ConfirmarEliminarModal';
import { optimizarCloudinary } from '../../../imagenes';
import { prepararImagen } from '../../../prepararImagen';
import { campoAdmin } from '../../../estilosAdmin';
import { useCategoriasPublicas } from '../../../hooks/useCategoriasPublicas';
import { tituloVisible } from '../../../titulos';

import { SelectAdmin } from '../../../components/SelectAdmin';
import { ProgresosAdmin } from './ProgresosAdmin';
// Mismo límite y misma regla de enlaces que el back.
const MAXIMO_SLIDES = 8;
const ENLACE_PERMITIDO = /^(\/(?!\/)\S*|https:\/\/\S+)$/;

type Imagen = File | string | null;
type CampoImagen = 'imagen' | 'imagenMovil';

interface Formulario {
  etiqueta: string;
  titulo: string;
  subtitulo: string;
  textoBoton: string;
  enlace: string;
  activo: boolean;
}

// Páginas del sitio a las que puede llevar el botón de una diapositiva. Las clases se suman solas.
const PAGINAS_FIJAS = [
  { valor: '/#clases', texto: 'Ver todas las clases' },
  { valor: '/mis-clases', texto: 'Mis clases (alumnas con sesión)' },
  { valor: '/registro', texto: 'Crear cuenta' },
];
const OTRA_DIRECCION = '__otra__';

const FORMULARIO_VACIO: Formulario = { etiqueta: '', titulo: '', subtitulo: '', textoBoton: '', enlace: '', activo: true };

const dosDigitos = (n: number) => String(n).padStart(2, '0');

/** URL para mostrar un archivo elegido (o la URL guardada). Libera el blob al cambiar. */
const useVistaImagen = (imagen: Imagen) => {
  const url = useMemo(() => (imagen instanceof File ? URL.createObjectURL(imagen) : imagen), [imagen]);
  useEffect(() => () => { if (imagen instanceof File && url) URL.revokeObjectURL(url); }, [imagen, url]);
  return url;
};

/** Renderiza la diapositiva a 1440×810 y la escala al ancho disponible, como se vería en un escritorio. */
const VistaPrevia = ({ slide }: { slide: HeroSlide }) => {
  const contenedor = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0.5);
  useEffect(() => {
    if (!contenedor.current) return;
    const observador = new ResizeObserver(([entrada]) => setEscala(entrada.contentRect.width / 1440));
    observador.observe(contenedor.current);
    return () => observador.disconnect();
  }, []);
  return (
    <div ref={contenedor} className="relative h-full max-w-full aspect-[16/9] overflow-hidden rounded-lg bg-[#F4F4F0]">
      <div className="absolute top-0 left-0 w-[1440px] h-[810px] origin-top-left pointer-events-none" style={{ transform: `scale(${escala})` }}>
        <HeroSlideVista slide={slide} indice={slide.orden} total={Math.max(slide.orden + 1, 1)} />
      </div>
    </div>
  );
};

const Etiqueta = ({ children, htmlFor, extra }: { children: React.ReactNode; htmlFor?: string; extra?: string }) => (
  <label htmlFor={htmlFor} className="flex items-baseline justify-between gap-3 text-sm font-bold text-gray-400 mb-2">
    <span>{children}</span>
    {extra && <span className="text-xs font-normal text-gray-500">{extra}</span>}
  </label>
);

const claseInput = campoAdmin;

type Medida = { ancho: number; alto: number };

/** Compara la imagen elegida con la medida recomendada (proporción y resolución). */
const AvisoMedida = ({ real, recomendada }: { real: Medida | null; recomendada: Medida }) => {
  if (!real) return null;
  const diferencia = Math.abs(real.ancho / real.alto - recomendada.ancho / recomendada.alto) / (recomendada.ancho / recomendada.alto);
  const medida = `${real.ancho} × ${real.alto} px`;
  if (diferencia > 0.03) {
    return <p className="text-[11px] text-amber-400 mt-1.5">Tu imagen mide {medida}: tiene otra proporción, así que se va a recortar en los bordes.</p>;
  }
  if (real.ancho < recomendada.ancho * 0.7) {
    return <p className="text-[11px] text-amber-400 mt-1.5">Tu imagen mide {medida}: la proporción está bien, pero puede verse borrosa en pantallas grandes.</p>;
  }
  return <p className="text-[11px] text-[#d7f250] mt-1.5">Tu imagen mide {medida}: perfecta.</p>;
};

const SelectorImagen = ({ titulo, ayuda, recomendada, imagen, onArchivo, onGaleria, onQuitar }: {
  titulo: string; ayuda: string; recomendada: Medida; imagen: Imagen;
  onArchivo: (f: File) => void; onGaleria: () => void; onQuitar?: () => void;
}) => {
  const vista = useVistaImagen(imagen);
  const [medidaReal, setMedidaReal] = useState<{ url: string; medida: Medida } | null>(null);
  return (
    <div>
      <Etiqueta extra={ayuda}>{titulo}</Etiqueta>
      <div className="flex gap-3 items-stretch">
        <div className="w-24 h-[88px] shrink-0 rounded-xl border border-white/10 bg-[#0d0d0d] overflow-hidden grid place-items-center">
          {vista ? (
            <img
              src={vista}
              alt=""
              className="w-full h-full object-cover"
              onLoad={(e) => setMedidaReal({ url: vista, medida: { ancho: e.currentTarget.naturalWidth, alto: e.currentTarget.naturalHeight } })}
            />
          ) : <span className="text-xs text-gray-600">Sin imagen</span>}
        </div>
        <div className="flex flex-col gap-2 flex-1">
          <label className="relative flex items-center justify-center gap-2 rounded-full border border-white/20 px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 cursor-pointer focus-within:border-[#d7f250]">
            <Upload size={14} /> Subir archivo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="absolute inset-0 opacity-0 cursor-pointer"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) onArchivo(f); e.target.value = ''; }}
            />
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={onGaleria} className="flex-1 flex items-center justify-center gap-2 rounded-full border border-white/20 px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 cursor-pointer">
              <Images size={14} /> Galería
            </button>
            {onQuitar && imagen && (
              <button type="button" onClick={onQuitar} aria-label={`Quitar ${titulo.toLowerCase()}`} className="rounded-full border border-white/20 px-3 text-white/70 hover:border-red-500 hover:text-red-400 cursor-pointer transition-colors">
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
      <p className="text-xs text-gray-500 mt-2">Recomendado: {recomendada.ancho} × {recomendada.alto} px.</p>
      <AvisoMedida real={vista && medidaReal?.url === vista ? medidaReal.medida : null} recomendada={recomendada} />
    </div>
  );
};

export const HeroAdminPage = () => {
  const queryClient = useQueryClient();
  const { data: slides = [], isLoading } = useQuery({ queryKey: ['hero-admin'], queryFn: obtenerHeroAdminRequest });

  // null = editor cerrado; 'nueva' = creando; HeroSlide = editando.
  const [editando, setEditando] = useState<HeroSlide | 'nueva' | null>(null);
  const [form, setForm] = useState<Formulario>(FORMULARIO_VACIO);
  const [imagen, setImagen] = useState<Imagen>(null);
  const [imagenMovil, setImagenMovil] = useState<Imagen>(null);
  const [galeriaPara, setGaleriaPara] = useState<CampoImagen | null>(null);
  const [aEliminar, setAEliminar] = useState<HeroSlide | null>(null);
  // Mientras se achican las imágenes todavía no hay pedido en curso: sin esto, un doble click guardaba dos veces.
  const [preparando, setPreparando] = useState(false);
  const { data: categorias = [] } = useCategoriasPublicas();
  // "Otra dirección": muestra el campo para escribirla (por ejemplo, Instagram).
  const [escribirEnlace, setEscribirEnlace] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);

  const refrescar = () => {
    queryClient.invalidateQueries({ queryKey: ['hero-admin'] });
    queryClient.invalidateQueries({ queryKey: ['hero'] });
  };

  const abrirEditor = (slide: HeroSlide | 'nueva') => {
    setEditando(slide);
    if (slide === 'nueva') {
      setForm(FORMULARIO_VACIO);
      setImagen(null);
      setImagenMovil(null);
    } else {
      setForm({
        etiqueta: slide.etiqueta ?? '', titulo: slide.titulo ?? '', subtitulo: slide.subtitulo ?? '',
        textoBoton: slide.textoBoton ?? '', enlace: slide.enlace ?? '', activo: slide.activo ?? true,
      });
      setImagen(slide.imagenUrl);
      setImagenMovil(slide.imagenMovilUrl ?? null);
    }
    setEscribirEnlace(false);
    requestAnimationFrame(() => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const cerrarEditor = () => setEditando(null);

  const guardarMutation = useMutation({
    mutationFn: ({ id, datos }: { id?: string; datos: FormData }) => (id ? actualizarHeroRequest(id, datos) : crearHeroRequest(datos)),
    onSuccess: (_r, { id }) => {
      toast.success(id ? 'Diapositiva guardada' : 'Diapositiva agregada al carrusel');
      refrescar();
      cerrarEditor();
    },
    onError: (error) => toast.error(typeof error === 'string' ? error : 'No se pudo guardar la diapositiva'),
  });

  const activoMutation = useMutation({
    mutationFn: (slide: HeroSlide) => {
      const datos = new FormData();
      datos.append('activo', String(!slide.activo));
      return actualizarHeroRequest(slide.id, datos);
    },
    onSuccess: (s) => { toast.success(s.activo ? 'Visible en la home' : 'Oculta de la home'); refrescar(); },
    onError: (error) => toast.error(typeof error === 'string' ? error : 'No se pudo cambiar la visibilidad'),
  });

  const ordenarMutation = useMutation({
    mutationFn: ordenarHeroRequest,
    onMutate: async (ids: string[]) => {
      await queryClient.cancelQueries({ queryKey: ['hero-admin'] });
      const anterior = queryClient.getQueryData<HeroSlide[]>(['hero-admin']);
      queryClient.setQueryData<HeroSlide[]>(['hero-admin'], (lista = []) =>
        ids.map((id, orden) => ({ ...lista.find(s => s.id === id)!, orden })));
      return { anterior };
    },
    onError: (error, _ids, contexto) => {
      queryClient.setQueryData(['hero-admin'], contexto?.anterior);
      toast.error(typeof error === 'string' ? error : 'No se pudo reordenar');
    },
    onSettled: refrescar,
  });

  const eliminarMutation = useMutation({
    mutationFn: (id: string) => eliminarHeroRequest(id),
    onSuccess: (_r, id) => {
      toast.success('Diapositiva eliminada');
      if (editando !== null && editando !== 'nueva' && editando.id === id) cerrarEditor();
      setAEliminar(null);
      refrescar();
    },
    onError: (error) => toast.error(typeof error === 'string' ? error : 'No se pudo eliminar la diapositiva'),
  });

  const mover = (indice: number, direccion: -1 | 1) => {
    const ids = slides.map(s => s.id);
    const destino = indice + direccion;
    if (destino < 0 || destino >= ids.length) return;
    [ids[indice], ids[destino]] = [ids[destino], ids[indice]];
    ordenarMutation.mutate(ids);
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagen) return toast.error('Elegí una imagen principal');
    const enlace = form.enlace.trim();
    if (enlace && !ENLACE_PERMITIDO.test(enlace)) return toast.error('La dirección tiene que empezar con https://');
    if (form.textoBoton.trim() && !enlace) return toast.error('Elegí a dónde lleva el botón');

    if (preparando || guardarMutation.isPending) return;
    const existente = editando !== 'nueva' && editando ? editando : null;
    const datos = new FormData();
    // Sin título, subtítulo ni etiqueta: la imagen ocupa todo el carrusel (el back los sigue aceptando).
    (['etiqueta', 'titulo', 'subtitulo'] as const).forEach(campo => datos.append(campo, ''));
    datos.append('textoBoton', form.textoBoton.trim());
    datos.append('enlace', enlace);
    datos.append('activo', String(form.activo));

    setPreparando(true);
    try {
      if (imagen instanceof File) datos.append('imagen', await prepararImagen(imagen));
      else if (imagen !== existente?.imagenUrl) datos.append('imagenUrl', imagen);

      if (imagenMovil instanceof File) datos.append('imagenMovil', await prepararImagen(imagenMovil));
      else if (imagenMovil && imagenMovil !== existente?.imagenMovilUrl) datos.append('imagenMovilUrl', imagenMovil);
      else if (!imagenMovil && existente?.imagenMovilUrl) datos.append('eliminarImagenMovil', 'true');
    } finally {
      setPreparando(false);
    }

    guardarMutation.mutate({ id: existente?.id, datos });
  };

  const vistaImagen = useVistaImagen(imagen);
  const vistaMovil = useVistaImagen(imagenMovil);
  const slideEnVista: HeroSlide = {
    id: 'vista-previa',
    orden: editando && editando !== 'nueva' ? editando.orden : slides.length,
    imagenUrl: vistaImagen || '',
    imagenMovilUrl: vistaMovil,
    etiqueta: null,
    titulo: null,
    subtitulo: null,
    textoBoton: form.textoBoton || null,
    enlace: form.enlace || null,
  };

  const opcionesEnlace = [
    ...PAGINAS_FIJAS,
    ...categorias.map((c) => ({ valor: `/categorias/${c.id}`, texto: tituloVisible(c.titulo) })),
  ];

  const cambiar = (campo: keyof Formulario) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [campo]: e.target.value }));

  if (isLoading) {
    return (
      <div className="min-h-[60vh] grid place-items-center">
        <Loader2 className="w-10 h-10 animate-spin text-[#d7f250]" />
      </div>
    );
  }

  const lleno = slides.length >= MAXIMO_SLIDES;

  return (
    <div className="max-w-7xl mx-auto pb-8">
      <GaleriaModal
        isOpen={galeriaPara !== null}
        onClose={() => setGaleriaPara(null)}
        onSelectImagen={(url) => {
          if (galeriaPara === 'imagen') setImagen(url);
          if (galeriaPara === 'imagenMovil') setImagenMovil(url);
          setGaleriaPara(null);
        }}
      />
      <ConfirmarEliminarModal
        isOpen={aEliminar !== null}
        onClose={() => setAEliminar(null)}
        onConfirm={() => aEliminar && eliminarMutation.mutate(aEliminar.id)}
        tituloItem={aEliminar?.titulo || `la diapositiva ${dosDigitos((aEliminar?.orden ?? 0) + 1)}`}
        mensaje={<>¿Segura que querés eliminar <strong className="text-white">la diapositiva {dosDigitos((aEliminar?.orden ?? 0) + 1)}</strong>? Deja de mostrarse en la home. Las imágenes quedan en la galería por si querés volver a usarlas.</>}
        estaEliminando={eliminarMutation.isPending}
      />

      {/* Mientras se edita, la página muestra solo el editor, arriba de todo (como editar una categoría). */}
      {editando !== null && (
        <div className="flex items-center gap-4 mb-5">
          <button type="button" onClick={cerrarEditor} aria-label="Volver al carrusel" title="Volver al carrusel" className="p-2 bg-[#d7f250] rounded-full text-[#131313] transition-colors cursor-pointer">
            <ArrowLeft size={24} />
          </button>
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              {editando === 'nueva' ? 'Nueva diapositiva' : `Editar la diapositiva ${editando.orden + 1}`}
            </h1>
            <p className="text-gray-400 text-sm truncate">Carrusel del inicio</p>
          </div>
        </div>
      )}

      {/* Encabezado */}
      {editando === null && (<>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="flex items-center gap-3 font-principal text-3xl font-black text-white md:text-5xl">
            <GalleryHorizontal className="text-[#d7f250] w-8 h-8 md:w-10 md:h-10 shrink-0" />
            <span className="mt-1 leading-none">Carrusel</span>
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-gray-400">
            Las diapositivas del inicio. Se muestran en este orden; las ocultas no aparecen en la home.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-500 tabular-nums">{slides.length} de {MAXIMO_SLIDES} diapositivas</span>
          <button
            type="button"
            onClick={() => abrirEditor('nueva')}
            disabled={lleno}
            title={lleno ? `Máximo ${MAXIMO_SLIDES} diapositivas` : undefined}
            className="flex items-center gap-2 bg-[#d7f250] hover:bg-[#c4dd46] text-[#131313] text-xs font-black uppercase tracking-widest px-4 py-3 rounded-full transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <Plus size={16} /> Nueva diapositiva
          </button>
        </div>
      </div>

      {slides.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-white/10 p-8 text-center mb-8">
          <p className="font-bold text-white">Todavía no hay diapositivas</p>
          <p className="text-sm text-gray-500 mt-2">Mientras tanto, la home muestra los dos banners de siempre.</p>
        </div>
      )}

      {/* Lista */}
      {/* Una sola fila que se desliza de costado: así la sección de progresos entra debajo. */}
      <ol className="flex gap-3 overflow-x-auto snap-x pb-3 mb-6 empty:hidden [scrollbar-width:thin] [scrollbar-color:#3f3f46_transparent]">
        {slides.map((slide, i) => {
          return (
            <li key={slide.id} className={`flex w-[230px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border bg-zinc-900/60 transition-colors border-white/5 hover:border-white/15 ${slide.activo ? '' : 'opacity-60'}`}>
              <div className="relative">
                <img src={optimizarCloudinary(slide.imagenUrl, 500)} alt="" className="aspect-[16/8] w-full object-cover" />
                <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 font-principal text-sm text-[#d7f250] tabular-nums">{dosDigitos(i + 1)}</span>
              </div>
              <div className="min-w-0 px-3 pt-2">
                <p className="text-sm font-bold text-white leading-tight truncate">
                  {slide.textoBoton ? `Botón "${slide.textoBoton}"` : `Diapositiva ${i + 1}`}
                </p>
                <p className="text-xs text-gray-400 truncate mt-0.5">
                  {slide.activo ? 'Visible' : 'Oculta'}
                  {slide.enlace ? ` · Lleva a: ${opcionesEnlace.find((o) => o.valor === slide.enlace)?.texto ?? slide.enlace}` : ''}
                  {slide.imagenMovilUrl ? ' · con versión móvil' : ''}
                </p>
              </div>
              <div className="mt-auto flex items-center justify-between gap-1 p-2.5 pt-2">
                <div className="flex gap-1">
                  <button type="button" onClick={() => mover(i, -1)} disabled={i === 0 || ordenarMutation.isPending} aria-label="Mover antes" title="Antes" className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-white/70 transition-all cursor-pointer disabled:opacity-20 disabled:pointer-events-none hover:text-black hover:bg-[#d7f250] hover:border-[#d7f250]"><ArrowLeft size={14} /></button>
                  <button type="button" onClick={() => mover(i, 1)} disabled={i === slides.length - 1 || ordenarMutation.isPending} aria-label="Mover después" title="Después" className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-white/70 transition-all cursor-pointer disabled:opacity-20 disabled:pointer-events-none hover:text-black hover:bg-[#d7f250] hover:border-[#d7f250]"><ArrowRight size={14} /></button>
                </div>
                <div className="flex gap-1">
                <button type="button" onClick={() => activoMutation.mutate(slide)} disabled={activoMutation.isPending} aria-label={slide.activo ? 'Ocultar' : 'Mostrar'} title={slide.activo ? 'Ocultar de la home' : 'Mostrar en la home'} className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-white/70 transition-all cursor-pointer disabled:opacity-20 disabled:pointer-events-none hover:text-white hover:bg-white/10">
                  {slide.activo ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                <button type="button" onClick={() => abrirEditor(slide)} aria-label="Editar" title="Editar" className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-white/70 transition-all cursor-pointer disabled:opacity-20 disabled:pointer-events-none hover:text-black hover:bg-[#d7f250] hover:border-[#d7f250]">
                  <Pencil size={14} />
                </button>
                <button type="button" onClick={() => setAEliminar(slide)} aria-label="Eliminar" title="Eliminar" className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-white/70 transition-all cursor-pointer disabled:opacity-20 disabled:pointer-events-none hover:text-white hover:bg-red-500/90 hover:border-red-500">
                  <Trash2 size={14} />
                </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <ProgresosAdmin />

      </>)}

      {/* Editor */}
      {editando !== null && (
        <div ref={editorRef} className="scroll-mt-6 overflow-hidden rounded-[24px] border border-neutral-800 bg-[#1a1a1a]">

          <form onSubmit={guardar} className="grid grid-cols-1 xl:grid-cols-2">
            {/* Textos y botones */}
            <div className="p-5 sm:p-6 flex flex-col gap-4 border-b xl:border-b-0 xl:border-r border-neutral-800">
              <p className="rounded-xl border border-white/5 bg-[#131313] p-4 text-sm leading-relaxed text-gray-400">
                Subí la imagen <strong className="text-white">ya armada con sus textos</strong>: ocupa todo el carrusel.
                Conviene subir también la versión para celulares; si no, en el teléfono se ve la horizontal más chica.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Etiqueta htmlFor="hero-boton" extra={`${form.textoBoton.length}/40`}>Texto del botón</Etiqueta>
                  <input id="hero-boton" maxLength={40} value={form.textoBoton} onChange={cambiar('textoBoton')} className={claseInput} placeholder="Ej: Ver clases" />
                </div>
                <div>
                  <Etiqueta htmlFor="hero-destino">El botón lleva a</Etiqueta>
                  <SelectAdmin
                    id="hero-destino"
                    value={escribirEnlace || (form.enlace && !opcionesEnlace.some((o) => o.valor === form.enlace)) ? OTRA_DIRECCION : form.enlace}
                    onChange={(valor) => {
                      setEscribirEnlace(valor === OTRA_DIRECCION);
                      setForm((f) => ({ ...f, enlace: valor === OTRA_DIRECCION ? '' : valor }));
                    }}
                    opciones={[
                      { valor: '', texto: 'Sin botón' },
                      ...PAGINAS_FIJAS.map((o) => ({ ...o, grupo: 'Páginas' })),
                      ...categorias.map((c) => ({ valor: `/categorias/${c.id}`, texto: tituloVisible(c.titulo), grupo: 'Una clase' })),
                      { valor: OTRA_DIRECCION, texto: 'Otra dirección (https://…)', grupo: 'Otra' },
                    ]}
                  />
                </div>
              </div>
              {(escribirEnlace || (form.enlace && !opcionesEnlace.some((o) => o.valor === form.enlace))) && (
                <div>
                  <Etiqueta htmlFor="hero-enlace">Dirección</Etiqueta>
                  <input id="hero-enlace" maxLength={500} value={form.enlace} onChange={cambiar('enlace')} className={claseInput} placeholder="https://instagram.com/…" />
                </div>
              )}

              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input type="checkbox" checked={form.activo} onChange={(e) => setForm(f => ({ ...f, activo: e.target.checked }))} className="w-4 h-4 accent-[#d7f250]" />
                <span className="text-sm font-bold text-gray-300">Visible en la home</span>
              </label>

              <div className="flex gap-3 border-t border-neutral-800 pt-4">
                <button type="button" onClick={cerrarEditor} className="flex items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white/10 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" disabled={preparando || guardarMutation.isPending} className="flex-1 flex items-center justify-center gap-2 rounded-full bg-[#d7f250] hover:bg-[#c4dd46] px-5 py-2.5 text-xs font-black uppercase tracking-widest text-[#131313] transition-colors disabled:opacity-40 cursor-pointer">
                  {preparando || guardarMutation.isPending ? <><Loader2 size={16} className="animate-spin" /> Guardando…</> : <><Save size={16} /> Guardar</>}
                </button>
              </div>
            </div>

            {/* Imágenes y vista previa */}
            <div className="p-5 sm:p-6 flex flex-col gap-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <SelectorImagen
                  titulo="Imagen principal"
                  ayuda="16:9 · máx. 8 MB"
                  recomendada={MEDIDAS_HERO.escritorio}
                  imagen={imagen}
                  onArchivo={setImagen}
                  onGaleria={() => setGaleriaPara('imagen')}
                />
                <SelectorImagen
                  titulo="Para celulares"
                  ayuda="Opcional · 4:5"
                  recomendada={MEDIDAS_HERO.celular}
                  imagen={imagenMovil}
                  onArchivo={setImagenMovil}
                  onGaleria={() => setGaleriaPara('imagenMovil')}
                  onQuitar={() => setImagenMovil(null)}
                />
              </div>
              <div className="w-full">
                <Etiqueta>Vista previa · escritorio</Etiqueta>
                {/* Marco del ancho de la columna y alto fijo: ensancharlo no agranda la página. */}
                <div className={`flex h-[300px] w-full items-center justify-center rounded-xl ${vistaImagen ? 'border border-neutral-800 bg-[#0d0d0d] p-2' : 'border-2 border-dashed border-white/10'}`}>
                  {vistaImagen ? (
                    <VistaPrevia slide={slideEnVista} />
                  ) : (
                    <span className="text-sm text-gray-500">Elegí una imagen para ver la vista previa</span>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
