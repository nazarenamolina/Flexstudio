import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PencilLine, LayoutGrid, List, ArchiveRestore, ChevronDown, Eye, Plus } from 'lucide-react';
import { useCategorias } from '../../../hooks/useCategorias';
import { ConfirmarEliminarModal } from '../../../components/ConfirmarEliminarModal';
import { motion, AnimatePresence } from 'framer-motion';
import { CategoriaCard } from '../../../components/CategoriaCard';
import { ErrorCargaAdmin } from '../../../components/ErrorCargaAdmin';
import { tituloVisible } from '../../../titulos';

type Vista = 'grid' | 'list';
// La vista elegida (galería o lista) se recuerda en este navegador.
const CLAVE_VISTA = 'flex-admin-vista-categorias';
const vistaGuardada = (): Vista => {
  try {
    return localStorage.getItem(CLAVE_VISTA) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
};

export const CategoriasPage = () => {
  const {
    categorias, isLoading, isError, isFetching, refetch, estaEliminando, handleEliminar, navigateANueva, navigateAEditar,
    categoriasEliminadas, handleRestaurar, estaRestaurando,
  } = useCategorias();
  const [verEliminadas, setVerEliminadas] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [categoriaAEliminar, setCategoriaAEliminar] = useState<{ id: string, titulo: string } | null>(null);
  const [viewMode, setVista] = useState<Vista>(vistaGuardada);
  const setViewMode = (vista: Vista) => {
    setVista(vista);
    try {
      localStorage.setItem(CLAVE_VISTA, vista);
    } catch {
      // Sin almacenamiento (modo privado): la vista vale solo para esta visita.
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 md:p-20 flex flex-col items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
          <PencilLine className="text-[#d7f250] w-12 h-12 opacity-20" />
        </motion.div>
      </div>
    );
  }

  const abrirModalConConfirmacion = (id: string, titulo: string) => {
    setCategoriaAEliminar({ id, titulo });
    setModalAbierto(true);
  };

  const ejecutarEliminacion = async () => {
    if (!categoriaAEliminar) return;
    handleEliminar(categoriaAEliminar.id);
    setModalAbierto(false);
  };

  const slideVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  };

  return (
    <div className="max-w-7xl mx-auto pb-8 overflow-hidden">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
        <motion.div layout className="space-y-1">
          <h1 className="text-3xl md:text-5xl font-black text-white flex items-center gap-3 font-principal">
            <PencilLine className="text-[#d7f250] w-8 h-8 md:w-10 md:h-10 shrink-0" />
            <span className="leading-none mt-1">Categorias</span>
          </h1>
        </motion.div>

        <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={navigateANueva}
          className="flex items-center gap-2 bg-[#d7f250] hover:bg-[#c4dd46] text-[#131313] text-xs font-black uppercase tracking-widest px-4 py-3 rounded-full transition-colors cursor-pointer"
        >
          <Plus size={16} /> Nueva categoría
        </button>

        {/* SWITCHER */}
        <div className="flex bg-zinc-900/80 p-1 rounded-full border border-white/5 blur-s shadow-2xl">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 px-4 rounded-full transition-all duration-300 flex items-center gap-2 ${viewMode === 'grid' ? 'bg-[#d7f250] text-[#131313] shadow-lg scale-95' : 'text-gray-500 hover:text-white'}`}
          >
            <LayoutGrid size={16} />
            <span className="text-[10px] font-bold uppercase tracking-widest hidden sm:inline">Galeria</span>
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 px-4 rounded-full transition-all duration-300 flex items-center gap-2 ${viewMode === 'list' ? 'bg-[#d7f250] text-[#131313] shadow-lg scale-95' : 'text-gray-500 hover:text-white'}`}
          >
            <List size={16} />
            <span className="text-[10px] font-bold uppercase tracking-widest hidden sm:inline">Lista</span>
          </button>
        </div>
        </div>
      </div>

      {isError && (
        <ErrorCargaAdmin que="las clases" onReintentar={() => refetch()} reintentando={isFetching} />
      )}

      {/* GRILLA / LISTA CONTENEDORA */}
      {!isError && <AnimatePresence mode="wait">
        <motion.div 
          key={viewMode}
          variants={slideVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          transition={{ duration: 0.25, ease: "easeInOut" }}
          className={`grid ${viewMode === 'grid' ? 'gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'gap-4 grid-cols-1'}`}
        >
          {categorias.length === 0 && (
            <p className="col-span-full rounded-2xl border border-white/5 bg-zinc-900/60 p-8 text-center text-gray-400">
              Todavía no hay categorías. Creá la primera con "Nueva categoría".
            </p>
          )}

          {categorias.map((cat) => (
            <CategoriaCard
              key={cat.id}
              categoria={cat}
              viewMode={viewMode}
              onEdit={navigateAEditar}
              onDelete={abrirModalConConfirmacion}
            />
          ))}
        </motion.div>
      </AnimatePresence>}

      {/* DADAS DE BAJA: siguen visibles para quienes las compraron y se pueden restaurar */}
      {categoriasEliminadas.length > 0 && (
        <div className="mt-12 border-t border-white/5 pt-6">
          <button
            onClick={() => setVerEliminadas((v) => !v)}
            className="flex items-center gap-2 text-gray-400 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors"
          >
            <ChevronDown size={16} className={`transition-transform ${verEliminadas ? 'rotate-180' : ''}`} />
            Dadas de baja ({categoriasEliminadas.length})
          </button>

          {verEliminadas && (
            <ul className="mt-4 space-y-3">
              {categoriasEliminadas.map((cat) => (
                <li
                  key={cat.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-900/60 border border-white/5 rounded-2xl p-4"
                >
                  <div>
                    <p className="text-white font-bold">{tituloVisible(cat.titulo)}</p>
                    <p className="text-gray-500 text-xs">
                      Fuera del catálogo. Quienes la compraron la siguen viendo.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/mis-clases/${cat.id}`}
                      className="flex items-center justify-center gap-2 border border-white/20 hover:bg-white/10 text-white text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-full transition-colors"
                    >
                      <Eye size={14} /> Ver
                    </Link>
                    <button
                      onClick={() => handleRestaurar(cat.id)}
                      disabled={estaRestaurando}
                      className="flex items-center justify-center gap-2 bg-[#d7f250] hover:bg-[#c4dd46] text-[#131313] text-xs font-black uppercase tracking-widest px-4 py-2 rounded-full transition-colors disabled:opacity-50"
                    >
                      <ArchiveRestore size={14} /> Restaurar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ConfirmarEliminarModal
        isOpen={modalAbierto}
        onClose={() => !estaEliminando && setModalAbierto(false)}
        onConfirm={ejecutarEliminacion}
        tituloItem={categoriaAEliminar ? tituloVisible(categoriaAEliminar.titulo) : ''}
        estaEliminando={estaEliminando}
        titulo="Dar de baja la clase"
        textoConfirmar="Sí, dar de baja"
        mensaje={
          <>
            <strong className="text-white">"{categoriaAEliminar && tituloVisible(categoriaAEliminar.titulo)}"</strong> deja de aparecer en el catálogo y no se
            puede comprar. Quienes ya la compraron la siguen viendo, y la podés restaurar cuando quieras desde
            "Dadas de baja".
          </>
        }
      />
    </div>
  );
};