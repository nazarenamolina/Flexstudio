import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type MouseEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, House } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useCerrarSesionAdmin } from '../../hooks/useCerrarSesionAdmin';
import { GRUPOS_MENU_ADMIN, estaActivo } from './menuAdmin';

const LOGO_BLANCO = 'https://res.cloudinary.com/dmp7mcwie/image/upload/f_auto,q_auto,c_limit,w_200/v1774490155/logofooter_u3j6cz.png';

/**
 * Menú lateral del panel (computadora): el logo lleva al sitio, las secciones van en grupos y abajo
 * queda la cuenta, con un menú para cerrar sesión. Si la pantalla es baja, se desplazan solo las
 * secciones; el logo y la cuenta quedan siempre a la vista.
 */
export const Sidebar = () => {
  const usuario = useAuthStore((s) => s.usuario);
  const location = useLocation();
  const cerrarSesion = useCerrarSesionAdmin();
  const secciones = useRef<HTMLElement>(null);
  // Nombre de la sección al pasar el mouse: flota al costado, así el desplazamiento no lo recorta.
  const [etiqueta, setEtiqueta] = useState<{ nombre: string; top: number; left: number } | null>(null);
  const [cuentaAbierta, setCuentaAbierta] = useState(false);
  const [sombras, setSombras] = useState({ arriba: false, abajo: false });
  const cuenta = useRef<HTMLDivElement>(null);

  const mostrar = (e: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>, nombre: string) => {
    const r = e.currentTarget.getBoundingClientRect();
    setEtiqueta({ nombre, top: r.top + r.height / 2, left: r.right + 14 });
  };
  const ocultar = () => setEtiqueta(null);

  // Desvanecido arriba o abajo cuando quedan secciones para desplazar.
  const medirSombras = () => {
    const s = secciones.current;
    if (!s) return;
    setSombras({ arriba: s.scrollTop > 4, abajo: s.scrollTop + s.clientHeight < s.scrollHeight - 4 });
  };
  useLayoutEffect(() => {
    medirSombras();
    window.addEventListener('resize', medirSombras);
    return () => window.removeEventListener('resize', medirSombras);
  }, []);

  // El menú de la cuenta se cierra tocando afuera, con Esc o al ir a otra sección.
  useEffect(() => {
    if (!cuentaAbierta) return;
    const afuera = (e: globalThis.MouseEvent) => { if (!cuenta.current?.contains(e.target as Node)) setCuentaAbierta(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setCuentaAbierta(false); };
    document.addEventListener('mousedown', afuera);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', afuera); document.removeEventListener('keydown', esc); };
  }, [cuentaAbierta]);

  const mascara = sombras.arriba && sombras.abajo ? '[mask-image:linear-gradient(transparent,#000_15%,#000_85%,transparent)]'
    : sombras.abajo ? '[mask-image:linear-gradient(#000_85%,transparent)]'
    : sombras.arriba ? '[mask-image:linear-gradient(transparent,#000_15%)]' : '';
  const inicial = usuario?.nombre?.charAt(0).toUpperCase() || 'A';

  return (
    <aside className="hidden md:flex fixed left-4 top-4 bottom-4 z-50 w-24 flex-col items-center rounded-2xl bg-[#1a1a1a] pt-4 pb-3.5 shadow-2xl">
      <Link to="/" aria-label="Flex Studio: ver el sitio" onMouseEnter={(e) => mostrar(e, 'Ver el sitio')} onMouseLeave={ocultar}
        onFocus={(e) => mostrar(e, 'Ver el sitio')} onBlur={ocultar}
        className="block w-[72px] shrink-0 rounded-lg pt-1 pb-2.5 opacity-95 outline-none hover:opacity-100 focus-visible:ring-2 focus-visible:ring-[#d7f250]">
        <img src={LOGO_BLANCO} alt="" className="block w-full" />
      </Link>
      <div className="mt-2 mb-0.5 h-px w-11 shrink-0 bg-white/[0.08]" />

      <nav ref={secciones} onScroll={() => { ocultar(); medirSombras(); }}
        className={`flex min-h-0 w-full flex-1 flex-col items-center overflow-y-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${mascara}`}>
        {GRUPOS_MENU_ADMIN.map((grupo, g) => (
          <div key={grupo.rotulo} className={`flex flex-col items-center gap-1.5 ${g > 0 ? 'mt-2 w-[52px] border-t border-white/[0.08] pt-2.5' : 'w-full'}`}>
            <span className="mb-0.5 text-[9px] font-bold uppercase leading-none tracking-[0.14em] text-neutral-600">{grupo.rotulo}</span>
            {grupo.items.map(({ name, path, icon: Icono }) => {
              const activo = estaActivo(path, location.pathname);
              return (
                <Link key={path} to={path} aria-label={name} aria-current={activo ? 'page' : undefined} onClick={() => setCuentaAbierta(false)}
                  onMouseEnter={(e) => mostrar(e, name)} onMouseLeave={ocultar} onFocus={(e) => mostrar(e, name)} onBlur={ocultar}
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors duration-150 outline-none hover:bg-[#d7f250] hover:text-[#111] focus-visible:bg-[#d7f250] focus-visible:text-[#111] ${activo ? 'bg-[#d7f250] text-[#131313]' : 'text-neutral-500'}`}>
                  <Icono size={22} strokeWidth={activo ? 2.5 : 2} />
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Cuenta: tu inicial; al tocarla, el menú con tus datos y cerrar sesión */}
      <div ref={cuenta} className="relative mt-2.5 shrink-0">
        <button type="button" onClick={() => { setCuentaAbierta((a) => !a); ocultar(); }} aria-haspopup="menu" aria-expanded={cuentaAbierta}
          aria-label="Tu cuenta" onMouseEnter={(e) => !cuentaAbierta && mostrar(e, 'Tu cuenta')} onMouseLeave={ocultar}
          className={`grid h-11 w-11 place-items-center rounded-full bg-[#7D39EB] pt-0.5 text-xl font-black leading-none text-white outline-offset-[3px] cursor-pointer hover:outline-2 hover:outline-[#a78bfa] focus-visible:outline-2 focus-visible:outline-[#a78bfa] ${cuentaAbierta ? 'outline-2 outline-[#a78bfa]' : ''}`}>
          {inicial}
        </button>
        {cuentaAbierta && (
          <div role="menu" className="absolute bottom-0 left-[calc(100%+30px)] z-[70] w-64 rounded-2xl border border-white/10 bg-[#1c1c1f] p-2 shadow-2xl">
            <div className="mb-1.5 flex items-center gap-2.5 border-b border-white/[0.08] px-2.5 pt-2.5 pb-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#7D39EB] font-black text-white">{inicial}</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{usuario?.nombre ?? 'Admin'}</p>
                <p className="truncate text-[11px] font-bold uppercase tracking-wide text-[#d7f250]">{usuario?.correo}</p>
              </div>
            </div>
            <Link to="/" role="menuitem" onClick={() => setCuentaAbierta(false)} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-[13px] font-semibold text-gray-200 hover:bg-white/[0.06]">
              <House size={18} /> Ver el sitio
            </Link>
            <button type="button" role="menuitem" onClick={cerrarSesion}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-[13px] font-semibold text-red-400 hover:bg-[#9a0002] hover:text-white cursor-pointer">
              <LogOut size={18} /> Cerrar sesión
            </button>
          </div>
        )}
      </div>

      {etiqueta && (
        <span role="tooltip" style={{ top: etiqueta.top, left: etiqueta.left }}
          className="pointer-events-none fixed z-[60] -translate-y-1/2 whitespace-nowrap rounded-full bg-[#d7f250] px-3.5 py-2.5 font-principal text-xs font-bold uppercase leading-none tracking-[0.12em] text-[#111] before:absolute before:-left-1 before:top-1/2 before:h-2.5 before:w-2.5 before:-translate-y-1/2 before:rotate-45 before:rounded-[2px] before:bg-[#d7f250] before:content-['']">
          {etiqueta.nombre}
        </span>
      )}
    </aside>
  );
};
