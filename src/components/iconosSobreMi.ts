import { Clock, GraduationCap, Heart, House, MapPin, Medal, PersonStanding, Star, Users, Video, type LucideIcon } from 'lucide-react';
import type { IconoSobreMi } from '../api/sobreMi';

/** Ícono de línea de cada dato de la biografía (la clave es la que se guarda en la base). */
export const ICONO_SOBRE_MI: Record<IconoSobreMi, { icono: LucideIcon; nombre: string }> = {
  graduacion: { icono: GraduationCap, nombre: 'Título' },
  persona: { icono: PersonStanding, nombre: 'Persona' },
  reloj: { icono: Clock, nombre: 'Reloj' },
  ubicacion: { icono: MapPin, nombre: 'Ubicación' },
  medalla: { icono: Medal, nombre: 'Medalla' },
  corazon: { icono: Heart, nombre: 'Corazón' },
  estrella: { icono: Star, nombre: 'Estrella' },
  video: { icono: Video, nombre: 'Video' },
  casa: { icono: House, nombre: 'Casa' },
  usuarios: { icono: Users, nombre: 'Personas' },
};
