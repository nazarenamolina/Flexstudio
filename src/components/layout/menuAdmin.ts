import {
  Users, LayoutDashboard, Video, ChartNoAxesCombined, GalleryHorizontal, Inbox, Tag, UserRound, Camera, type LucideIcon,
} from 'lucide-react';

export interface ItemMenuAdmin {
  name: string;
  path: string;
  icon: LucideIcon;
}

/** Secciones del panel, agrupadas. La usan el menú lateral y el menú del celular (AdminLayout). */
export const GRUPOS_MENU_ADMIN: { rotulo: string; items: ItemMenuAdmin[] }[] = [
  {
    rotulo: 'Resumen',
    items: [
      { name: 'Dashboard', path: '/admin', icon: ChartNoAxesCombined },
      { name: 'Clientes', path: '/admin/clientes', icon: Users },
      { name: 'Solicitudes', path: '/admin/solicitudes', icon: Inbox },
      { name: 'Cupones', path: '/admin/cupones', icon: Tag },
    ],
  },
  {
    rotulo: 'Clases',
    items: [
      { name: 'Categorías', path: '/admin/categorias', icon: LayoutDashboard },
      { name: 'Videos', path: '/admin/videos', icon: Video },
    ],
  },
  {
    rotulo: 'Sitio',
    items: [
      { name: 'Carrusel', path: '/admin/carrusel', icon: GalleryHorizontal },
      { name: 'Sobre mí', path: '/admin/sobre-mi', icon: UserRound },
      { name: 'Instagram', path: '/admin/instagram', icon: Camera },
    ],
  },
];

/** El Dashboard ('/admin') solo está activo en su ruta exacta; el resto, también en sus subpáginas. */
export const estaActivo = (path: string, actual: string) => (path === '/admin' ? actual === path : actual.startsWith(path));
