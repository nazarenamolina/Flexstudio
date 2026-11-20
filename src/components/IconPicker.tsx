import { useEffect, useRef, useState } from 'react';
import {
  Video, Headphones, Infinity as InfinityIcon, Award, Star, Heart,
  Zap, Shield, Smartphone, BookOpen, CheckCircle, Users, ChevronDown,
} from 'lucide-react';
const ICONS_DISPONIBLES = {
  Video: Video,
  Headphones: Headphones,
  // La clave "Infinity" queda igual: es el nombre que se guarda en la base para cada beneficio.
  Infinity: InfinityIcon,
  Award: Award,
  Star: Star,
  Heart: Heart,
  Zap: Zap,
  Shield: Shield,
  Smartphone: Smartphone,
  BookOpen: BookOpen,
  CheckCircle: CheckCircle,
  Users: Users,
};

export type IconName = keyof typeof ICONS_DISPONIBLES;

// Nombres para leer en pantalla y en lectores de pantalla.
const NOMBRES: Record<IconName, string> = {
  Video: 'Video', Headphones: 'Auriculares', Infinity: 'Infinito', Award: 'Medalla', Star: 'Estrella',
  Heart: 'Corazón', Zap: 'Rayo', Shield: 'Escudo', Smartphone: 'Celular', BookOpen: 'Libro',
  CheckCircle: 'Tilde', Users: 'Personas',
};

interface IconPickerProps {
  value: string;
  onChange: (iconName: string) => void;
}

/**
 * Un botón con el ícono elegido; al tocarlo se despliegan los 12 para cambiarlo. Antes se mostraban
 * todos a la vista en cada beneficio y la lista se hacía muy larga.
 */
export const IconPicker = ({ value, onChange }: IconPickerProps) => {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const Actual = ICONS_DISPONIBLES[value as IconName] || CheckCircle;

  // Se cierra al tocar afuera o con Escape.
  useEffect(() => {
    if (!abierto) return;
    const alTocar = (e: MouseEvent) => {
      if (contenedor.current && !contenedor.current.contains(e.target as Node)) setAbierto(false);
    };
    const alTeclear = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('mousedown', alTocar);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('mousedown', alTocar);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [abierto]);

  return (
    <div ref={contenedor} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-haspopup="true"
        aria-expanded={abierto}
        aria-label={`Ícono: ${NOMBRES[value as IconName] ?? 'Tilde'}. Cambiar`}
        title="Cambiar ícono"
        className={`flex h-[50px] items-center gap-1 rounded-xl border px-3 transition-colors cursor-pointer ${
          abierto ? 'border-[#d7f250] bg-[#d7f250] text-[#131313]' : 'border-white/[0.06] bg-[#232323] text-[#d7f250] hover:border-white/15'
        }`}
      >
        <Actual size={20} />
        <ChevronDown size={14} className={`transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {abierto && (
        <div role="group" aria-label="Elegí un ícono" className="absolute left-0 top-full z-30 mt-2 grid w-max grid-cols-6 gap-1.5 rounded-xl border border-neutral-700 bg-[#1a1a1a] p-2 shadow-2xl">
          {(Object.entries(ICONS_DISPONIBLES) as [IconName, typeof Video][]).map(([name, IconComponent]) => (
            <button
              key={name}
              type="button"
              onClick={() => { onChange(name); setAbierto(false); }}
              aria-pressed={value === name}
              title={NOMBRES[name]}
              aria-label={NOMBRES[name]}
              className={`rounded-lg border p-2.5 transition-colors cursor-pointer ${
                value === name
                  ? 'bg-[#d7f250] border-[#d7f250] text-[#131313]'
                  : 'bg-[#131313] border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white'
              }`}
            >
              <IconComponent size={18} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const DynamicIcon = ({ name, className }: { name: string, className?: string }) => {
  const IconComponent = ICONS_DISPONIBLES[name as IconName] || CheckCircle;
  return <IconComponent className={className} />;
};
