import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { obtenerCategoriaPorIdRequest } from "../api/categoria";
import { ShoppingCart, Check, PlayCircle, Loader2, SearchX, ArrowLeft, ArrowRight } from "lucide-react";
import MuxPlayer from "@mux/mux-player-react/lazy";
import { DynamicIcon } from "../components/IconPicker";
import { useMoneda } from "../hooks/useMoneda";
import { useCartStore } from "../store/cartStore";
import { useAuthStore } from "../store/authStore";
import { ScrollReveal } from "../components/ScrollReveal";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { DatosCurso } from "../components/DatosCurso";
import { ListaMeses } from "../components/ListaMeses";
import { claveEstadosModulos } from "../hooks/useSincronizarCarrito";
import { obtenerEstadosModulosRequest } from "../api/modulos";
import { estadosParaVisitante, nombreModulo, type ModuloConEstado } from "../modulos";
import { precioEn, formatearPrecio } from "../precios";
import { IMAGEN_RESPALDO_CLASE, optimizarCloudinary } from "../imagenes";
import { claseTarjeta, claseBotonPrincipal } from "./auth/estilos";
import { partesDelTitulo, tituloVisible } from "../titulos";
import { TituloSeccion, contenedorPublico as contenedor } from "../components/TituloSeccion";

// Texto que muestra Google debajo del título de una clase. Usa el más completo que haya cargado
// el admin (la descripción de la tarjeta suele ser de pocas palabras); si no hay ninguno, uno
// genérico, para que nunca quede vacío o con la descripción de la home.
const LARGO_MINIMO_TEXTO = 60;
const descripcionParaGoogle = (clase: { titulo: string; descripcionCard?: string | null; descripcionBreve?: string | null; descripcionDetallada?: string | null }) => {
  const nombre = tituloVisible(clase.titulo);
  const textos = [clase.descripcionDetallada, clase.descripcionBreve, clase.descripcionCard]
    .map((t) => t?.replace(/\s+/g, ' ').trim())
    .filter((t): t is string => !!t);
  const texto = textos.find((t) => t.length >= LARGO_MINIMO_TEXTO) ?? textos[0];
  return texto
    ? `${nombre}: ${texto}`
    : `${nombre}: clase online de flexibilidad con Cande Imbaud. Videos para entrenar a tu ritmo, desde casa.`;
};

const CategoriaDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  // La portada no cargó (por ejemplo, se borró de Cloudinary): se muestra la foto de respaldo.
  const [fotoRota, setFotoRota] = useState(false);

  // Misma caché que el resto del sitio para el detalle de una clase.
  const { data: categoria, isPending: cargando, error } = useQuery({
    queryKey: ["categoria", id],
    queryFn: () => obtenerCategoriaPorIdRequest(id!),
    enabled: !!id,
    retry: 1,
  });
  const { moneda, cargandoMoneda } = useMoneda();
  const descripcionGoogle = categoria ? descripcionParaGoogle(categoria) : null;
  useTituloPagina(categoria && tituloVisible(categoria.titulo), descripcionGoogle);
  const addToCart = useCartStore((state) => state.addToCart);
  const cartItems = useCartStore((state) => state.cartItems);
  const esAdmin = useAuthStore((state) => state.usuario?.rol === 'ADMIN');
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const idUsuario = useAuthStore((state) => state.usuario?.id);
  const estados = useQuery({
    queryKey: claveEstadosModulos(idUsuario, id),
    queryFn: () => obtenerEstadosModulosRequest(id!),
    enabled: !!id && isAuthenticated,
  });

  if (cargando) {
    return (
      <div className="flex min-h-screen items-center justify-center" aria-busy>
        <Loader2 className="h-10 w-10 animate-spin text-[#131313]" />
      </div>
    );
  }

  if (error || !categoria) {
    // La API devuelve el mensaje como texto (por ejemplo, "La categoría con ID … no existe").
    return (
      <div className="flex min-h-screen items-center justify-center px-4 pt-20">
        <div role="alert" className={`${claseTarjeta} max-w-md w-full p-8 text-center flex flex-col items-center gap-4 text-[#131313]`}>
          <SearchX className="h-12 w-12" />
          <h1 className="font-principal text-3xl uppercase">Clase no encontrada</h1>
          <p className="text-neutral-600">Puede que ya no esté disponible o que el enlace esté incompleto.</p>
          <Link to="/#clases" className={claseBotonPrincipal.replace('w-full', 'w-auto')}>Ver todas las clases</Link>
        </div>
      </div>
    );
  }

  const { cursiva: primeraParte, destacada: segundaParte } = partesDelTitulo(categoria.titulo);
  const titulo = tituloVisible(categoria.titulo);
  // Con sesión manda lo que dice el back. Si todavía no respondió, se muestra lo mismo que a un
  // visitante; la compra la vuelve a validar el back.
  const modulos: ModuloConEstado[] = isAuthenticated && estados.data
    ? estados.data
    : estadosParaVisitante(categoria.modulos ?? []);
  const cargandoEstados = isAuthenticated && estados.isPending;
  // El admin entra a cualquier clase sin comprarla.
  const tieneAcceso = esAdmin || modulos.some((m) => m.estado === 'VIGENTE');
  const siguienteParaComprar = modulos.find((m) => m.comprable && m.estado === 'COMPRABLE') ?? modulos.find((m) => m.comprable);
  const idEnCarrito = cartItems[0]?.id;
  // Sin precio en la moneda del visitante no se puede comprar (el back la rechazaría).
  const precio = siguienteParaComprar ? precioEn(siguienteParaComprar, moneda) : null;
  const estaEnCarrito = !!siguienteParaComprar && idEnCarrito === siguienteParaComprar.id;

  const handleAgregarAlCarrito = (modulo: ModuloConEstado) => {
    const nombre = nombreModulo(modulo);
    const reemplaza = !!idEnCarrito && idEnCarrito !== modulo.id;
    addToCart({
      id: modulo.id,
      idCategoria: categoria.id,
      titulo: categoria.titulo,
      nombreModulo: nombre,
      precioArs: modulo.precioArs,
      precioUsd: modulo.precioUsd,
      imagenTarjeta: categoria.imagenTarjeta,
    });
    toast.success((t) => (
      <span className="flex items-center gap-3">
        {reemplaza ? `Se compra de a un entrenamiento: ahora tu carrito tiene "${nombre}".` : `Agregaste "${nombre}" al carrito.`}
        <button
          type="button"
          onClick={() => { toast.dismiss(t.id); navigate('/carrito'); }}
          className="shrink-0 rounded-full bg-[#d7f250] px-3 py-1 text-xs font-bold uppercase text-[#131313] cursor-pointer"
        >
          Ver carrito
        </button>
      </span>
    ), { duration: 5000 });
  };

  // Botón principal del hero: ver los videos, retomar un pago o sumar el mes que sigue.
  const botonLima = 'w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-2xl px-6.5 py-4 font-principal text-[19px] font-bold uppercase tracking-wide transition-colors cursor-pointer';
  const botonPrincipal = tieneAcceso ? (
    <button type="button" onClick={() => navigate(`/mis-clases/${categoria.id}`)} className={`${botonLima} bg-[#d7f250] text-[#161616] hover:bg-white`}>
      <PlayCircle size={20} /> Ver mis videos
    </button>
  ) : siguienteParaComprar?.pagoEnProceso ? (
    <a href="#meses" className={`${botonLima} bg-amber-100 text-[#161616] hover:bg-white`}>
      Pago del entrenamiento {siguienteParaComprar.numero} en proceso
    </a>
  ) : siguienteParaComprar ? (
    <button
      type="button"
      onClick={() => handleAgregarAlCarrito(siguienteParaComprar)}
      disabled={estaEnCarrito || cargandoMoneda || cargandoEstados || precio === null}
      className={`${botonLima} max-sm:gap-3 max-sm:px-5 max-sm:text-[clamp(14px,4.6vw,17px)] bg-[#d7f250] text-[#161616] hover:bg-white disabled:cursor-not-allowed disabled:bg-white disabled:opacity-80`}
    >
      {cargandoMoneda ? 'Calculando precio…'
        : precio === null ? 'No disponible en tu moneda'
        : estaEnCarrito ? <><Check size={20} /> Ya está en tu carrito</>
        : (
          <>
            {/* Celular: el carrito pegado al borde izquierdo y el texto centrado, con el precio entero en su propia línea. Computadora: todo en una línea. */}
            <ShoppingCart size={20} className="shrink-0" />
            <span className="max-sm:flex-1 max-sm:text-center">
              <span className="whitespace-nowrap">Agregar entrenamiento {siguienteParaComprar.numero}</span>
              <span className="max-sm:hidden"> · </span>
              <span className="whitespace-nowrap max-sm:block">{formatearPrecio(precio, moneda)}</span>
            </span>
            {/* Mismo ancho que el carrito, del otro lado: así el texto queda centrado en el botón. */}
            <span aria-hidden="true" className="w-5 shrink-0 sm:hidden" />
          </>
        )}
    </button>
  ) : (
    <span className={`${botonLima} bg-white text-[#161616] opacity-80 cursor-default`}>Próximamente</span>
  );

  return (
    <main className="min-h-screen w-full overflow-x-hidden">
      <DatosCurso clase={categoria} titulo={titulo} descripcion={descripcionGoogle ?? titulo} />

      {/* HERO: qué es y el botón para empezar */}
      <section className="relative overflow-hidden bg-[#111] text-white">
        <img
          src={fotoRota || !categoria.imagenHero ? IMAGEN_RESPALDO_CLASE : optimizarCloudinary(categoria.imagenHero, 1600)}
          onError={() => setFotoRota(true)}
          alt=""
          className="absolute inset-x-0 top-0 h-[360px] w-full object-cover object-[55%_15%] md:inset-0 md:h-full md:object-[70%_30%]"
        />
        {/* Celular: la foto ocupa un alto fijo arriba y el texto va siempre debajo, sobre fondo oscuro, aunque la descripción sea larga. */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[361px] bg-[linear-gradient(180deg,rgba(17,17,17,.35)_0%,rgba(17,17,17,.05)_35%,rgba(17,17,17,.4)_70%,#111_100%)] md:inset-0 md:h-auto md:bg-[linear-gradient(90deg,#111_0%,rgba(17,17,17,.85)_38%,rgba(17,17,17,.15)_75%),linear-gradient(0deg,#111_0%,transparent_35%)]" />

        <div className={`${contenedor} relative flex flex-col pt-[76px] pb-9 md:min-h-[660px] md:pt-32 md:pb-13`}>
          <Link to="/#clases" className="inline-flex items-center gap-2 self-start text-sm text-[#cfcfcf] transition-colors hover:text-[#d7f250] max-md:rounded-full max-md:bg-black/45 max-md:px-3 max-md:py-1.5 max-md:text-white max-md:backdrop-blur-sm">
            <ArrowLeft size={16} /> Todas las clases
          </Link>

          <ScrollReveal direction="up" className="mt-[206px] md:mt-auto md:pt-10">
            <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#d7f250]">Clase online · A tu ritmo</span>
            <h1 className="mt-3 leading-[0.9]">
              {primeraParte && (
                <span className="relative z-10 -mb-[0.18em] block origin-left -rotate-2 font-cursiva text-[clamp(2.4rem,10vw,3rem)] md:text-[clamp(3rem,6vw,5.6rem)] font-bold">
                  {primeraParte}
                </span>
              )}
              <span className="block break-words font-principal text-[clamp(2.6rem,13.5vw,4rem)] md:text-[clamp(4rem,10vw,9rem)] font-bold uppercase tracking-[-0.03em] text-[#d7f250]">
                {segundaParte}
              </span>
            </h1>
            {categoria.descripcionDetallada && (
              <p className="mt-5 max-w-[620px] text-[17px] leading-[1.65] text-[#c9c9c9]">{categoria.descripcionDetallada}</p>
            )}

            <div className="mt-7.5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {botonPrincipal}
              {categoria.playbackIdMuestra ? (
                <a href="#adelanto" className={`${botonLima} text-white shadow-[inset_0_0_0_2px_rgba(255,255,255,.35)] hover:bg-white hover:text-[#161616]`}>
                  <PlayCircle size={20} /> Ver adelanto
                </a>
              ) : modulos.length > 0 && (
                <a href="#meses" className={`${botonLima} text-white shadow-[inset_0_0_0_2px_rgba(255,255,255,.35)] hover:bg-white hover:text-[#161616]`}>
                  Ver entrenamientos
                </a>
              )}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ADELANTO: el video de prueba, arriba porque es lo que más convence */}
      {categoria.playbackIdMuestra && (
        <section id="adelanto" className="scroll-mt-28 pt-20 md:pt-28">
          <div className={`${contenedor} grid items-center gap-7 md:grid-cols-[4fr_8fr] md:gap-14`}>
            <ScrollReveal direction="right">
              <TituloSeccion tamano="mediano">
                Adelanto<br />
                <span className="inline-block -rotate-[4deg] align-top font-cursiva normal-case tracking-normal text-[#5d5a52] text-[0.42em]">del entrenamiento</span>
              </TituloSeccion>
              <p className="mt-4.5 max-w-[40ch] leading-[1.7] text-[#5d5a52]">
                Un pedacito de la primera clase: así son los videos, la explicación y el ritmo.
              </p>
            </ScrollReveal>

            <ScrollReveal direction="left" delay={0.15}>
              <div className="relative overflow-hidden rounded-[22px] bg-[#111] shadow-[0_20px_50px_rgba(0,0,0,.18)]">
                <span className="pointer-events-none absolute left-4.5 top-4.5 z-10 rounded-full bg-[#FDFDF8] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#161616]">
                  Video de prueba · gratis
                </span>
                <MuxPlayer
                  playbackId={categoria.playbackIdMuestra}
                  metadataVideoTitle={`Adelanto - ${titulo}`}
                  primaryColor="#ffffff"
                  accentColor="#d7f250"
                  style={{ width: '100%', aspectRatio: '16/9', '--mux-player-control-bar-base-color': 'rgba(19, 19, 19, 0.85)' }}
                />
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* QUÉ INCLUYE */}
      <section className="pt-20 md:pt-28">
        <div className={contenedor}>
          <ScrollReveal direction="up">
            <TituloSeccion tamano="mediano" cursiva="¡sumate!">Qué incluye</TituloSeccion>
            <p className="mt-4 max-w-[60ch] leading-[1.7] text-[#5d5a52]">
              {categoria.descripcionBreve || 'Acceso a todos los videos de la clase, a tu ritmo y desde cualquier dispositivo.'}
            </p>
          </ScrollReveal>

          {categoria.beneficios && categoria.beneficios.length > 0 && (
            <div className="mt-10 grid gap-3.5 md:grid-cols-2">
              {categoria.beneficios.map((beneficio, index) => (
                <ScrollReveal key={index} direction="up" delay={(index % 2) * 0.1} className="h-full">
                  <div className="group h-full rounded-[22px] bg-[#d7f250] p-7 transition-colors duration-300 hover:bg-[#161616] active:bg-[#161616]">
                    <DynamicIcon
                      name={beneficio.icono || 'CheckCircle'}
                      className="h-7 w-7 text-[#161616] transition-colors duration-300 group-hover:text-[#d7f250] group-active:text-[#d7f250]"
                    />
                    <h3 className="mt-4.5 mb-2 font-principal text-2xl font-bold uppercase leading-[1.05] text-[#161616] transition-colors duration-300 group-hover:text-[#d7f250] group-active:text-[#d7f250]">
                      {beneficio.titulo}
                    </h3>
                    <p className="text-[15px] leading-relaxed text-[#3d3b35] transition-colors duration-300 group-hover:text-[#b9b6ad] group-active:text-[#b9b6ad]">
                      {beneficio.descripcion}
                    </p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* MESES: se compran de a uno */}
      {modulos.length > 0 && (
        <section id="meses" className="scroll-mt-28 pt-20 md:pt-28">
          <div className={contenedor}>
            <TituloSeccion tamano="mediano" cursiva="de a uno, a tu ritmo">Entrenamientos</TituloSeccion>
            <p className="mt-4 max-w-[62ch] leading-[1.7] text-[#5d5a52]">
              Empezá por el primer entrenamiento y agarrale la mano a las bases a tu ritmo. Cuando completes los videos, vas a poder continuar con el siguiente para seguir progresando correctamente hacia lo que querés lograr.
            </p>
            <ListaMeses idCategoria={categoria.id} modulos={modulos} idEnCarrito={idEnCarrito} onAgregar={handleAgregarAlCarrito} />
          </div>
        </section>
      )}

      {/* CIERRE: banda oscura con el botón, pegada al footer */}
      <section aria-label="Empezar la clase" className="relative mt-24 overflow-hidden bg-[#161616] py-20 text-white md:mt-32 md:py-21">
        <div className={`${contenedor} relative z-10 flex flex-col items-start gap-10 md:flex-row md:items-end md:justify-between`}>
          <h2 className="font-principal text-[clamp(2.8rem,6vw,6rem)] font-bold uppercase leading-none tracking-tight">
            Tu flexibilidad<br />empieza{' '}
            <span className="inline-block -rotate-3 font-cursiva normal-case tracking-normal text-[#d7f250] text-[1.1em]">acá.</span>
          </h2>
          {tieneAcceso ? (
            <Link to={`/mis-clases/${categoria.id}`} className={`${botonLima} shrink-0 bg-[#d7f250] text-[#161616] hover:bg-white`}>
              <PlayCircle size={20} /> Ver mis videos
            </Link>
          ) : siguienteParaComprar && (
            <a href="#meses" className={`${botonLima} shrink-0 bg-[#d7f250] text-[#161616] hover:bg-white`}>
              {siguienteParaComprar.numero === 1 ? 'Empezar con el entrenamiento 1' : `Seguir con el entrenamiento ${siguienteParaComprar.numero}`} <ArrowRight size={20} />
            </a>
          )}
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute left-5 bottom-3 md:left-auto md:right-10 md:bottom-0 whitespace-nowrap font-cursiva leading-none text-transparent [-webkit-text-stroke:2px_#262626] text-[clamp(4.5rem,17vw,14rem)]">
          flexstudio
        </span>
      </section>
    </main>
  );
};

export default CategoriaDetailPage;
