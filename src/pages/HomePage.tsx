import { useState } from 'react';
import { Loader2, RotateCw, ArrowRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import toast from 'react-hot-toast';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
import { enviarConsultaRequest } from '../api/contacto';
import { mensajeDeError } from '../api/errores';
import { useCategoriasPublicas } from '../hooks/useCategoriasPublicas';
import { CarruselDestacadas } from '../components/CarruselDestacadas';
import { Tiktok, Instagram } from 'react-bootstrap-icons';
import { ScrollReveal } from '../components/ScrollReveal';
import { HeroCarrusel } from '../components/HeroCarrusel';
import { GaleriaInicio } from '../components/GaleriaInicio';
import { CarruselProgresos } from '../components/CarruselProgresos';
import { TituloSeccion, contenedorPublico as contenedor } from '../components/TituloSeccion';

const contactoSchema = z.object({
  // Mismos límites que el DTO del back (contacto.dto.ts).
  nombre: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(100, 'El nombre es muy largo (máximo 100 caracteres)'),
  correo: z.string().trim().email('Ingresá un correo electrónico válido').max(255, 'El correo es muy largo'),
  mensaje: z.string().trim().min(10, 'El mensaje debe tener al menos 10 caracteres').max(1000, 'El mensaje es muy largo (máximo 1000 caracteres)'),
});

type ContactoFormValues = z.infer<typeof contactoSchema>;

// Campos del formulario: solo una línea abajo; en foco o con error cambia de color.
const claseCampo = (conError: boolean) =>
  `w-full bg-transparent border-0 border-b-2 py-2.5 text-[17px] text-[#161616] placeholder-[#8a877f] outline-none transition-colors duration-200 ${conError ? 'border-red-500' : 'border-[#161616] focus:border-[#d7f250] focus:shadow-[0_2px_0_#d7f250]'}`;
const claseRotulo = 'block text-xs font-bold uppercase tracking-[0.12em] text-[#161616]';
const claseError = 'mt-1.5 text-xs text-red-600 font-semibold';

const REDES = [
  { nombre: 'Instagram', usuario: '@flex_studioc', enlace: 'https://www.instagram.com/flex_studioc', Icono: Instagram },
  { nombre: 'TikTok', usuario: '@flexstudioc', enlace: 'https://www.tiktok.com/@flexstudioc', Icono: Tiktok },
];

const HomePage = () => {
  const { data: categorias = [], isPending: cargando, isLoadingError: isError, refetch, isFetching } = useCategoriasPublicas();
  const [flippedCard, setFlippedCard] = useState<string | number | null>(null);

  const { executeRecaptcha } = useGoogleReCaptcha();
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<ContactoFormValues>({
    resolver: zodResolver(contactoSchema),
  });

  const onSubmitContacto = async (data: ContactoFormValues) => {
    // Sin reCAPTCHA (script bloqueado por un bloqueador de anuncios o sin conexión) el back rechaza el envío.
    if (!executeRecaptcha) {
      toast.error('No pudimos cargar la verificación de seguridad. Recargá la página o escribime por Instagram.', { id: 'contacto' });
      return;
    }
    let captchaToken: string;
    try {
      captchaToken = await executeRecaptcha('contacto_home');
    } catch {
      toast.error('Falló la verificación de seguridad. Recargá la página y volvé a intentar.', { id: 'contacto' });
      return;
    }
    try {
      const respuesta = await enviarConsultaRequest({ ...data, captchaToken });
      toast.success(respuesta.mensaje || '¡Consulta enviada! Te respondo lo antes posible.', { id: 'contacto' });
      reset();
    } catch (error) {
      toast.error(mensajeDeError(error, 'No pudimos enviar tu consulta. Revisá tu conexión y volvé a intentar.'), { id: 'contacto' });
    }
  };

  return (
    <main className="min-h-screen font-sans text-[#161616] pt-[63px] lg:pt-[58px]">
      <h1 className="sr-only">Flex Studio: clases online de flexibilidad con Cande Imbaud</h1>
      <HeroCarrusel />

      <section id="clases" className="scroll-mt-24 pt-20 md:pt-28 overflow-hidden">
        <div className={contenedor}>
          <ScrollReveal direction="up">
            <TituloSeccion cursiva="elegí la tuya">Clases</TituloSeccion>
          </ScrollReveal>
          {/* El carrusel muestra todas las clases (primero las destacadas). En el celular llega hasta el
              borde de la pantalla: las tarjetas de los costados se cortan ahí y no contra el margen. */}
          {cargando ? (
            <div className="w-full text-center py-16">
              <p className="text-xl text-gray-400 font-bold animate-pulse">Cargando clases disponibles...</p>
            </div>
          ) : isError ? (
            <div className="w-full flex flex-col items-center text-center gap-4 py-16">
              <p className="text-gray-500">No pudimos cargar las clases.</p>
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="inline-flex items-center gap-2 rounded-xl bg-[#131313] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#d7f250] hover:text-[#131313] disabled:opacity-60"
              >
                <RotateCw size={16} className={isFetching ? 'animate-spin' : ''} /> Reintentar
              </button>
            </div>
          ) : categorias.length === 0 ? (
            <div className="w-full text-center py-16">
              <p className="text-gray-400">Pronto vas a encontrar acá las clases disponibles.</p>
            </div>
          ) : (
            <ScrollReveal direction="up" delay={0.15} className="mt-8 max-md:-mx-5 md:mt-10">
              <CarruselDestacadas
                categorias={categorias}
                flippedCard={flippedCard}
                setFlippedCard={setFlippedCard}
              />
            </ScrollReveal>
          )}
        </div>
      </section>

      <section id="galeria" className="scroll-mt-24 pt-20 md:pt-28">
        <div className={contenedor}>
          <ScrollReveal direction="up" className="mb-10 md:mb-12">
            <TituloSeccion cursiva="@flex_studioc">En clase</TituloSeccion>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={0.1}>
            <GaleriaInicio />
          </ScrollReveal>
        </div>
      </section>

      {/* Progresos: fotos de antes y después que carga el admin */}
      <CarruselProgresos />

      <section id="consulta" className="scroll-mt-28 overflow-x-clip pt-20 md:pt-28">
        {/* Celular: título, formulario y redes, en ese orden. Computadora: título y redes a la izquierda, formulario a la derecha. */}
        <div className={`${contenedor} grid grid-cols-1 items-start gap-y-10 lg:grid-cols-[5fr_7fr] lg:gap-x-16 lg:gap-y-0`}>
          <ScrollReveal direction="right" className="lg:col-start-1 lg:row-start-1">
            <h2 className="font-principal font-bold uppercase leading-none tracking-tight text-[clamp(3.2rem,6vw,6.4rem)]">
              ¿Tenés una<br />consulta?
            </h2>
            <p className="mt-3 font-cursiva text-3xl text-[#5d5a52]">te respondo lo antes posible</p>
          </ScrollReveal>

          <ScrollReveal direction="right" className="max-lg:order-1 lg:col-start-1 lg:row-start-2 lg:mt-12">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-[#5d5a52]">O escribime a mis redes</p>
              {REDES.map(({ nombre, usuario, enlace, Icono }) => (
                <a
                  key={nombre}
                  href={enlace}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-4 border-t border-[#d9d8d0] py-4 font-principal text-xl sm:text-2xl font-bold uppercase transition-opacity duration-200 hover:opacity-60"
                >
                  <span className="flex items-center gap-3"><Icono size={22} aria-hidden="true" /> {nombre}</span>
                  <span>{usuario} ↗</span>
                </a>
              ))}
            </div>
          </ScrollReveal>

          <ScrollReveal direction="left" delay={0.1} className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <form onSubmit={handleSubmit(onSubmitContacto)} noValidate className="grid gap-6">
              <div>
                <label htmlFor="contacto-nombre" className={claseRotulo}>Nombre</label>
                <input
                  type="text"
                  placeholder="Tu nombre"
                  className={claseCampo(!!errors.nombre)}
                  id="contacto-nombre" autoComplete="name" aria-invalid={!!errors.nombre} aria-describedby={errors.nombre ? 'contacto-nombre-error' : undefined}
                  {...register('nombre')}
                />
                {errors.nombre && <p id="contacto-nombre-error" role="alert" className={claseError}>{errors.nombre.message}</p>}
              </div>

              <div>
                <label htmlFor="contacto-correo" className={claseRotulo}>E-mail</label>
                <input
                  type="email"
                  placeholder="correo@ejemplo.com"
                  className={claseCampo(!!errors.correo)}
                  id="contacto-correo" autoComplete="email" aria-invalid={!!errors.correo} aria-describedby={errors.correo ? 'contacto-correo-error' : undefined}
                  {...register('correo')}
                />
                {errors.correo && <p id="contacto-correo-error" role="alert" className={claseError}>{errors.correo.message}</p>}
              </div>

              <div>
                <label htmlFor="contacto-mensaje" className={claseRotulo}>Consulta</label>
                <textarea
                  rows={4}
                  placeholder="Contame qué necesitás"
                  className={`${claseCampo(!!errors.mensaje)} resize-none`}
                  id="contacto-mensaje" aria-invalid={!!errors.mensaje} aria-describedby={errors.mensaje ? 'contacto-mensaje-error' : undefined}
                  {...register('mensaje')}
                />
                {errors.mensaje && <p id="contacto-mensaje-error" role="alert" className={claseError}>{errors.mensaje.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 flex items-center justify-between gap-3 rounded-[18px] bg-[#d7f250] px-6 py-5 font-principal text-2xl sm:text-3xl font-bold uppercase text-[#161616] transition-colors duration-300 hover:bg-[#161616] hover:text-[#d7f250] active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-3"><Loader2 className="animate-spin w-6 h-6" /> Enviando...</span>
                ) : (
                  <>Enviar <ArrowRight className="w-7 h-7" /></>
                )}
              </button>
              <p className="text-[11px] text-[#5d5a52] leading-tight">
                Protegido por reCAPTCHA - <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline hover:text-[#161616]">Privacidad</a> y <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer" className="underline hover:text-[#161616]">Términos</a>.
              </p>
            </form>
          </ScrollReveal>
        </div>
      </section>

      {/* Frase final: banda oscura que se une con el footer. */}
      <section aria-label="Frase de Cande" className="relative mt-24 md:mt-32 overflow-hidden bg-[#161616] text-white py-20 md:py-24">
        <div className={`${contenedor} relative z-10`}>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#d7f250]">Lo que creo</p>
          <blockquote className="mt-4 font-principal font-bold uppercase leading-none tracking-tight text-[clamp(3rem,7.4vw,8rem)]">
            La flexibilidad<br />no se fuerza,{' '}
            <span className="inline-block -rotate-3 font-cursiva normal-case tracking-normal text-[#d7f250] text-[1.12em]">se entrena.</span>
          </blockquote>
          <p className="mt-6 flex items-center gap-3.5 text-xs font-bold uppercase tracking-[0.12em] text-[#bdbdbd]">
            <span aria-hidden="true" className="h-0.5 w-15 bg-[#d7f250]" /> Cande Imbaud
          </p>
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute left-5 bottom-3 md:left-auto md:right-10 md:bottom-0 whitespace-nowrap font-cursiva leading-none text-transparent [-webkit-text-stroke:2px_#262626] text-[clamp(4.5rem,17vw,14rem)]">
          flexstudio
        </span>
      </section>
    </main>
  );
};

export default HomePage;
