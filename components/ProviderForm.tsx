import React, { useState, useEffect } from 'react';
import { Save, X, Building, Phone, MapPin, FileText, Truck, Loader2 } from 'lucide-react';

interface ProviderFormProps {
  onCancel: () => void;
  onSave: (data: any) => void;
  initialData?: any;
}

const ProviderForm: React.FC<ProviderFormProps> = ({ onCancel, onSave, initialData }) => {
  const [formData, setFormData] = useState({
    cuit: '',
    razonSocial: '',
    condicionPago: 'Contado',
    telefono: '',
    direccion: '',
    localidad: ''
  });
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        cuit: initialData.cuit || '',
        razonSocial: initialData.razon_social || '',
        condicionPago: initialData.condicion_pago || 'Contado',
        telefono: initialData.telefono || '',
        direccion: initialData.direccion || '',
        localidad: initialData.localidad || ''
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    try {
      await onSave({
        cuit: formData.cuit,
        razon_social: formData.razonSocial, 
        telefono: formData.telefono,
        direccion: formData.direccion,
        localidad: formData.localidad,
        condicion_pago: formData.condicionPago,
        id: initialData?.id
      });
      onCancel();
    } catch (err) {
      console.error(err);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-0 lg:p-4 animate-m3-sheet">
      <div className="w-full h-full lg:h-auto lg:max-h-[90vh] lg:max-w-4xl bg-[#FAF3E1] lg:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20">
        
        <header className="h-20 px-6 lg:px-8 bg-emerald-700 text-white flex justify-between items-center shrink-0 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/10 rounded-2xl border border-white/10 shadow-inner">
                <Truck size={24} />
            </div>
            <div className="flex flex-col">
              <h2 className="text-base lg:text-lg font-black uppercase tracking-tighter leading-none">
                {initialData ? 'Editar Proveedor' : 'Nuevo Proveedor'}
              </h2>
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-emerald-300 mt-1">Gestión de Abastecimiento</p>
            </div>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-emerald-800 rounded-full transition-colors">
            <X size={24}/>
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 lg:p-10 space-y-8 scrollbar-hide bg-[#FAF3E1]/50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* SECCIÓN FISCAL */}
            <div className="space-y-6">
              <h3 className="text-[11px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-emerald-200 pb-2 flex items-center gap-2">
                <FileText size={16}/> Identificación Fiscal
              </h3>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">CUIT</label>
                <input name="cuit" value={formData.cuit} onChange={handleChange} className="w-full px-4 py-4 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-sm outline-none shadow-sm" placeholder="00-00000000-0" required />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Razón Social</label>
                <input name="razonSocial" value={formData.razonSocial} onChange={handleChange} className="w-full px-4 py-4 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-sm outline-none shadow-sm" required placeholder="Nombre legal" />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Forma de Pago</label>
                <select name="condicionPago" value={formData.condicionPago} onChange={handleChange} className="w-full px-4 py-4 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-sm outline-none shadow-sm appearance-none">
                  <option value="Contado">Contado</option>
                  <option value="Boleta contra Boleta">Boleta contra Boleta</option>
                </select>
              </div>
            </div>

            {/* SECCIÓN CONTACTO */}
            <div className="space-y-6">
              <h3 className="text-[11px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-emerald-200 pb-2 flex items-center gap-2">
                <MapPin size={16}/> Ubicación y Contacto
              </h3>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Teléfono</label>
                <input type="tel" name="telefono" value={formData.telefono} onChange={handleChange} className="w-full px-4 py-4 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-sm outline-none shadow-sm" placeholder="WhatsApp / Fijo" />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Dirección</label>
                <input name="direccion" value={formData.direccion} onChange={handleChange} className="w-full px-4 py-4 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-sm outline-none shadow-sm" placeholder="Calle y Nro" />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Localidad</label>
                <input name="localidad" value={formData.localidad} onChange={handleChange} className="w-full px-4 py-4 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-sm outline-none shadow-sm" placeholder="Ciudad / Provincia" />
              </div>
            </div>
          </div>

          <div className="pt-6 pb-10 lg:pb-0">
            <button type="submit" disabled={isPending} className="w-full py-5 bg-emerald-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2">
              {isPending ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
              {initialData ? 'Guardar Cambios' : 'Registrar Proveedor'}
            </button>
          </div>
        </form>

        <footer className="hidden lg:flex p-6 bg-white border-t justify-end gap-3 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
           <button type="button" onClick={onCancel} className="px-10 py-4 bg-slate-100 text-slate-500 rounded-2xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all">Cancelar</button>
        </footer>
      </div>
    </div>
  );
};

export default ProviderForm;