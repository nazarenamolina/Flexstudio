// src/pages/carrito/CarritoMP.tsx
import { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { obtenerMiPerfilRequest, type CheckoutPerfilData } from '../../api/usuario';
import Stepper from './components/Stepper';
import Paso1Carrito from './components/Paso1Carrito';
import Paso2Formulario from './components/Paso2Formulario';
import Paso3Resumen from './components/Paso3Resumen';
import { useSincronizarCarrito } from '../../hooks/useSincronizarCarrito';

 
const CarritoMP = () => {
  const usuario = useAuthStore((state) => state.usuario);
  const [pasoElegido, setPasoActual] = useState(1);
  // Si el carrito queda vacío (por ejemplo, la revalidación quitó una clase dada de baja), se
  // vuelve al paso 1, que muestra el carrito vacío en lugar de un resumen sin clases.
  const carritoVacio = useCartStore((state) => state.cartItems.length === 0);
  const pasoActual = carritoVacio ? 1 : pasoElegido;
  // Cada paso arranca arriba de todo: si no, el paso nuevo se abría a la altura del botón que se tocó.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pasoActual]);
  // Al entrar al checkout se revalida el carrito contra el catálogo y las clases ya compradas.
  useSincronizarCarrito({ siempre: true });

  const [formData, setFormData] = useState<CheckoutPerfilData>({
    documentoIdentidad: '',
    telefono: '',
    direccion: '',
    provincia: '',
    ciudad: '',
    codigoPostal: ''
  });

  useEffect(() => {
    const fetchDatosExtra = async () => {
      try {
        const datosBD = await obtenerMiPerfilRequest();
        setFormData({
          documentoIdentidad: datosBD.documentoIdentidad || '',
          telefono: datosBD.telefono || '',
          direccion: datosBD.direccion || '',
          provincia: datosBD.provincia || '',
          ciudad: datosBD.ciudad || '',
          codigoPostal: datosBD.codigoPostal || '',
        });
      } catch {
        console.warn("No se pudo precargar la info del perfil.");
      }
    };
    if (usuario) fetchDatosExtra();
  }, [usuario]);

  return (
    <section className="min-h-screen text-[#131313] pt-24 pb-12 px-4 md:px-6 font-sans">
      <Stepper pasoActual={pasoActual} />
      
      {pasoActual === 1 && (
        <Paso1Carrito onNext={() => setPasoActual(2)} />
      )}
      
      {pasoActual === 2 && (
        <Paso2Formulario 
          formData={formData} 
          usuario={usuario}
          onPrev={() => setPasoActual(1)}
          onNext={(datosValidados) => {
            setFormData(datosValidados); 
            setPasoActual(3); 
          }}
        />
      )}
      
      {pasoActual === 3 && (
        <Paso3Resumen 
          formData={formData}
          usuario={usuario}
          onPrev={() => setPasoActual(2)}
        />
      )}
    </section>
  );
};

export default CarritoMP;