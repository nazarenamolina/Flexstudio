import { useForm } from 'react-hook-form';
import { AlertCircle } from 'lucide-react';
import { type CheckoutPerfilData } from '../../../api/usuario';
import { useMoneda } from '../../../hooks/useMoneda';
import { type Usuario } from '../../../api/auth';

interface Props {
  formData: CheckoutPerfilData;
  usuario: Usuario | null;
  onPrev: () => void;
  onNext: (datosValidados: CheckoutPerfilData) => void;
}

type FormValues = CheckoutPerfilData;

const Paso2Formulario = ({ formData, usuario, onPrev, onNext }: Props) => {

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    defaultValues: formData,
    mode: 'onTouched'
  });

  const inputClass = "border-[1px] border-neutral-400 rounded-md px-4 py-3 text-sm focus:outline-none focus:border-[#d7f250] transition-colors w-full text-[#131313]";
  const inputErrorClass = "bg-red-500/5 border-[1px] border-red-500 rounded-md px-4 py-3 text-sm focus:outline-none transition-colors w-full text-black";
  const disabledInputClass = "border-[1px] border-neutral-400 rounded-md px-4 py-3 text-sm cursor-not-allowed w-full";

  const onSubmit = (data: FormValues) => {
    onNext(data);
  };

  // Misma regla que el precio y la pasarela: si se paga con MercadoPago se pide el CUIT/CUIL.
  const { esArgentina } = useMoneda();

  return (
    <div className="bg-white bg-[url('https://res.cloudinary.com/dmp7mcwie/image/upload/f_auto,q_auto/v1774312699/fondo_hwrosv.png')] border border-neutral-100 w-full sm:w-[70%] mx-auto p-6 md:p-8 rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col transition-shadow hover:shadow-[0_8px_30px_rgba(215,242,80,0.15)]">
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-4xl mx-auto w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
        
        <div className="flex flex-col gap-2">
          <label htmlFor="checkout-nombre" className="font-principal font-semibold text-neutral-800">Nombre Completo</label>
          <input id="checkout-nombre" type="text" value={`${usuario?.nombre || ''} ${usuario?.apellido || ''}`} disabled className={disabledInputClass} />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="checkout-pais" className="font-principal font-semibold text-neutral-800">País de Residencia</label>
          <input id="checkout-pais" type="text" value={usuario?.pais || 'No definido'} disabled title="El país se define al registrarse." className={disabledInputClass} />
        </div>

        <div className="flex flex-col gap-2 md:col-span-2 relative">
          <label htmlFor="checkout-correo" className="font-principal font-semibold text-neutral-800">Correo Electrónico</label>
          <input id="checkout-correo" type="email" value={usuario?.correo || ''} disabled className={disabledInputClass} />
        </div>

        {esArgentina && (
          <div className="flex flex-col gap-2">
            <label className="font-principal font-semibold text-neutral-800">Datos de facturación: </label>
            <div className="flex flex-col gap-3 md:col-span-2 p-5 border-[1px] border-neutral-400 rounded-xl">
              
              <label htmlFor="checkout-cuit" className="font-bold text-sm text-neutral-800">CUIT / CUIL</label>
              
              {/* Input exclusivo de CUIT/CUIL */}
              <div className="flex flex-col gap-1">
                <input
                  id="checkout-cuit"
                  type="text"
                  inputMode="numeric"
                  placeholder="Ej: 20123456789"
                  className={errors.documentoIdentidad ? inputErrorClass : inputClass}
                  {...register('documentoIdentidad', { 
                    required: 'El CUIT/CUIL es obligatorio.',
                    validate: (value) => {
                      if (!value) return true;
                      
                      if (value.length !== 11) return 'El CUIT/CUIL debe tener exactamente 11 números.';
                      if (!/^\d+$/.test(value)) return 'El CUIT/CUIL sólo debe contener números.';
                      
                      const base = value.slice(0, -1);
                      const digitoVerificador = parseInt(value.slice(-1));
                      const multiplicadores = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
                      let total = 0;
                      
                      for (let i = 0; i < multiplicadores.length; i++) {
                        total += parseInt(base[i]) * multiplicadores[i];
                      }
                      
                      const resto = total % 11;
                      const calculado = resto === 0 ? 0 : resto === 1 ? 9 : 11 - resto;
                      
                      return calculado === digitoVerificador || 'El CUIT/CUIL ingresado es inválido.';
                    }
                  })}
                />
                {errors.documentoIdentidad && (
                  <span className="text-red-600 text-xs flex items-center gap-1 mt-1">
                    <AlertCircle size={12} /> {errors.documentoIdentidad.message}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="checkout-telefono" className="font-principal font-semibold text-neutral-800">Número de teléfono</label>
          <input
            id="checkout-telefono"
            type="tel"
            className={errors.telefono ? inputErrorClass : inputClass}
            {...register('telefono', { 
              pattern: { value: /^[0-9+ ]+$/, message: 'Solo números y el signo +' }
            })} 
          />
          {errors.telefono && <span className="text-red-600 text-xs">{errors.telefono.message}</span>}
        </div>

        <div className="flex flex-col gap-2 md:col-span-2">
          <label htmlFor="checkout-direccion" className="font-principal font-semibold text-neutral-800">Dirección Completa</label>
          <input id="checkout-direccion" type="text" placeholder="Ej: Calle Falsa 123, Piso 2..." className={inputClass} {...register('direccion')} />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="checkout-provincia" className="font-principal font-semibold text-neutral-800">Provincia / Estado</label>
          <input id="checkout-provincia" type="text" className={inputClass} {...register('provincia')} />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="checkout-ciudad" className="font-principal font-semibold text-neutral-800">Ciudad</label>
          <input id="checkout-ciudad" type="text" className={inputClass} {...register('ciudad')} />
        </div>
        
        <div className="flex flex-col gap-2 md:col-span-2">
          <label htmlFor="checkout-cp" className="font-principal font-semibold text-neutral-800">Código Postal</label>
          <input id="checkout-cp" type="text" className={inputClass} {...register('codigoPostal')} />
        </div>
      </div>

      <div className="flex justify-center items-center gap-3 sm:gap-4 pt-12">
        <button type="button" onClick={onPrev} className="flex items-center justify-center gap-3 rounded-2xl max-sm:flex-1 bg-[#131313]/60 px-6 sm:px-8 py-3 sm:py-4 font-principal text-lg sm:text-xl font-bold text-[#fff]/90 shadow-sm transition-all duration-400 hover:-translate-y-1 hover:bg-[#131313] hover:text-white hover:shadow-md cursor-pointer">
          Anterior
        </button>
        <button type="submit" className="flex items-center justify-center gap-3 rounded-2xl max-sm:flex-1 bg-neon-pink px-6 sm:px-8 py-3 sm:py-4 font-principal text-lg sm:text-xl font-bold text-[#131313]/90 shadow-sm transition-all duration-400 hover:-translate-y-1 hover:bg-[#131313] hover:text-white hover:shadow-md cursor-pointer">
          Siguiente
        </button>
      </div>
    </form>
    </div>
  );
};

export default Paso2Formulario;