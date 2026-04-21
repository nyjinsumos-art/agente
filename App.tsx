import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import StatisticsView from './components/StatisticsView';
import ClientForm from './components/ClientForm';
import ArticleForm from './components/ArticleForm';
import InvoiceFormSimple from './components/InvoiceFormSimple';
import SupplierOrderForm from './components/SupplierOrderForm';
import LoginForm from './components/LoginForm';
import ConfirmDialog from './components/ConfirmDialog';
import AgentForm from './components/AgentForm';
import TransporterForm from './components/TransporterForm';
import ProviderForm from './components/ProviderForm';
import UserForm from './components/UserForm';
import SettlementView from './components/SettlementView';
import GenericTable from './components/GenericTable';
import AiAssistant from './components/AiAssistant';
import CompanyForm from './components/CompanyForm';
import CajaView from './components/CajaView';
import ClientFollowUpView from './components/ClientFollowUpView';
import PriceUpdatePanel from './components/PriceUpdatePanel';
import BottomNav from './components/BottomNav';
import { ViewState } from './types';
import BarcodeScanner from './components/BarcodeScanner';
import { Menu, RefreshCw, Loader2, LogOut, Printer, TrendingUp, DollarSign, Camera } from 'lucide-react';
import { generateSalesPDF } from './lib/salesPdfGenerator';
import { generateOrderPDF } from './lib/pdfGenerator';

const API_URL = './api.php';

const CATEGORY_HIERARCHY = [
  { keywords: ['CAMISETA'], label: 'CAMISETAS' },
  { keywords: ['CAMISETA CIUDAD'], label: 'CAMISETAS CIUDAD' },
  { keywords: ['BOLSA TELA', 'BOLSA DE TELA'], label: 'BOLSA TELA' },
  { keywords: ['BANDA ELASTICA', 'BANDAS ELASTICAS'], label: 'BANDAS ELASTICAS' },
  { keywords: ['ARRANQUE CHICO'], label: 'ARRANQUES CHICOS' },
  { keywords: ['ARRANQUE GRUESO'], label: 'ARRANQUES GRUESOS' },
  { keywords: ['ARRANQUE FINO', 'ARRANQUE AD'], label: 'ARRANQUES FINOS' },
  { keywords: ['PAPEL'], label: 'PAPELES' },
  { keywords: ['LAMINA', 'FOLEX'], label: 'LAMINAS' },
  { keywords: ['FILM PVC'], label: 'FILM PVC' },
  { keywords: ['ETIQUETA BALANZA'], label: 'ETIQUETA BALANZA' },
  { keywords: ['TICKET'], label: 'TICKET' },
  { keywords: ['RESIDUO'], label: 'RESIDUOS' },
  { keywords: ['CONSORCIO'], label: 'CONSORCIO' },
  { keywords: ['FREEZER', 'HORNO'], label: 'FREEZER Y HORNO' },
  { keywords: ['ROLLO OGAREÑO'], label: 'ROLLOS OGAREÑOS' },
  { keywords: ['EXPANDIDO', 'BANDEJA'], label: 'EXPANDIDO' },
  { keywords: ['MOTEX'], label: 'ETIQUETA DE MOTEX' },
  { keywords: ['CINTA'], label: 'CINTAS' },
  { keywords: ['DESCARTABLE'], label: 'DESCARTABLE' },
  { keywords: ['GUANTE'], label: 'GUANTES' },
  { keywords: ['POLIPROPILENO'], label: 'POLIPROPILENO' },
  { keywords: ['RESMA'], label: 'RESMAS' }
];

const getArgentinaDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
};

const getArgentinaDateTime = () => {
  const d = new Date();
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(d);
  const time = new Intl.DateTimeFormat('es-AR', { 
    timeZone: 'America/Argentina/Buenos_Aires',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false 
  }).format(d);
  return `${date} ${time}`;
};

const sortOrderItems = (list: any[]) => {
  const itemsWithOrder = list.map((it, idx) => ({ ...it, originalIdx: idx }));
  return itemsWithOrder.sort((a, b) => {
    const descA = String(a.descripcion || '').toUpperCase().trim();
    const descB = String(b.descripcion || '').toUpperCase().trim();
    const cantA = Number(a.cantidad || 0);
    const cantB = Number(b.cantidad || 0);
    
    const getBlockAndRank = (desc: string, cant: number) => {
      if (desc.includes('SALDO') || desc.includes('ANTERIOR')) return { block: 0, rank: 0 };
      if (cant < 0) return { block: 4, rank: 0 };
      if (desc.includes('DEVOLUCION')) return { block: 3, rank: 0 };
      if (desc.includes('ENTREGA') || desc.includes('TRANSFERENCIA')) return { block: 2, rank: 0 };
      for (let i = 0; i < CATEGORY_HIERARCHY.length; i++) {
        const category = CATEGORY_HIERARCHY[i];
        if (category.keywords.some(k => desc.startsWith(k))) return { block: 1, rank: i };
      }
      return { block: 1, rank: 999 };
    };

    const posA = getBlockAndRank(descA, cantA);
    const posB = getBlockAndRank(descB, cantB);

    if (posA.block !== posB.block) return posA.block - posB.block;
    if (posA.block === 1 && posA.rank !== posB.rank) return posA.rank - posB.rank;
    return a.originalIdx - b.originalIdx;
  });
};

const formatCurrency = (val: number) => {
  return val.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.PANEL);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdatingPrices, setIsUpdatingPrices] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [toasts, setToasts] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  
  const [confirmModal, setConfirmModal] = useState<{isOpen: boolean, title: string, message: string, onConfirm: () => void} | null>(null);
  
  const [data, setData] = useState<any>({ 
    agents: [], transporters: [], clients: [], providers: [], 
    articles: [], budgets: [], orders: [], users: [], empresa: []
  });

  const [selectedOrderDate, setSelectedOrderDate] = useState(getArgentinaDate());
  const [selectedVentaDate, setSelectedVentaDate] = useState(getArgentinaDate());
  const [selectedBudgetIds, setSelectedBudgetIds] = useState<any[]>([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState<any[]>([]);
  const [isScanningSearch, setIsScanningSearch] = useState(false);
  const [inventorySearchTerm, setInventorySearchTerm] = useState('');

  const addToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);

  const totalVentasDia = useMemo(() => {
    return (data.budgets || [])
      .filter((b: any) => String(b.fecha || '').split(' ')[0] === selectedVentaDate && b.estado !== 'Anulado')
      .reduce((acc: number, curr: any) => acc + (Number(curr.total) || 0), 0);
  }, [data.budgets, selectedVentaDate]);

  const totalPedidosDia = useMemo(() => {
    return (data.orders || [])
      .filter((o: any) => String(o.fecha || '').split(' ')[0] === selectedOrderDate && o.estado !== 'Anulado')
      .reduce((acc: number, curr: any) => acc + (Number(curr.total) || 0), 0);
  }, [data.orders, selectedOrderDate]);

  const safeFetch = async (url: string, options?: any) => {
    try {
      const res = await fetch(url, options);
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        console.error("Server returned non-JSON:", text);
        throw new Error("El servidor no respondió correctamente.");
      }
    } catch (e: any) {
      throw e;
    }
  };

  const syncData = useCallback(async () => {
    if (!session?.admin_id) return;
    setIsSyncing(true);
    try {
      const result = await safeFetch(`${API_URL}?action=sync_all&admin_id=${session.admin_id}`);
      const mapped: any = {};
      Object.keys(result).forEach(k => mapped[k] = result[k].data || []);
      setData(mapped);
    } catch (e: any) { 
      addToast(e.message, "error"); 
    } finally { 
      setIsSyncing(false); 
    }
  }, [session, addToast]);

  useEffect(() => {
    const saved = sessionStorage.getItem('gestor_mas_session');
    if (saved) setSession(JSON.parse(saved));
    setIsAuthChecking(false);
  }, []);

  useEffect(() => { if (session?.admin_id) syncData(); }, [session, syncData]);

  const handleSave = async (table: string, payload: any) => {
    if (!session?.admin_id) return;
    setIsSyncing(true);
    try {
      const isBudget = (table === 'presupuestos' || table === 'presupuesto');
      const isOrder = (table === 'pedidos' || table === 'pedido');
      const isArticle = (table === 'articulos' || table === 'articulo');
      const budgetId = payload.presupuesto_id || payload.id;
      
      let oldDate = null;
      if (isBudget && budgetId) {
        const oldBudget = data.budgets.find((b: any) => String(b.presupuesto_id || b.id) === String(budgetId));
        if (oldBudget && oldBudget.fecha) {
          oldDate = String(oldBudget.fecha).split(' ')[0];
        }
      }

      // Si es un pedido manual, asegurar el orden antes de guardar
      if (isOrder && payload.items) {
        payload.items = sortOrderItems(payload.items);
      }

      const finalPayload = { ...payload, admin_id: session.admin_id };
      if (isArticle) {
        finalPayload.fecha_modificacion = getArgentinaDateTime();
      }

      const result = await safeFetch(`${API_URL}?action=save&table=${table}&admin_id=${session.admin_id}`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(finalPayload) 
      });
      
      if (result.error) throw new Error(result.error);
      const pId = String(result.last_id || budgetId);

      if (isBudget) {
        const newDate = payload.fecha || getArgentinaDate();

        const syncOrdersForSpecificDate = async (targetDate: string) => {
          let budgetList = [...(data.budgets || [])];
          const idx = budgetList.findIndex(b => String(b.presupuesto_id || b.id) === pId);
          if (idx > -1) {
            budgetList[idx] = { ...budgetList[idx], ...payload, presupuesto_id: pId };
          } else {
            budgetList.push({ ...payload, presupuesto_id: pId });
          }

          const budgetsForDate = budgetList.filter(b => String(b.fecha).split(' ')[0] === targetDate && b.estado !== 'Anulado');

          const budgetItemsByProv = new Map<string, any[]>();
          budgetsForDate.forEach(b => {
            const bItems = Array.isArray(b.items) ? b.items : JSON.parse(b.items || '[]');
            bItems.forEach((it: any) => {
              const art = data.articles.find((a: any) => String(a.id) === String(it.articleId));
              const prov = (art?.proveedor || it.proveedor || "Sin Proveedor").trim().toUpperCase();
              if (!budgetItemsByProv.has(prov)) budgetItemsByProv.set(prov, []);
              budgetItemsByProv.get(prov)?.push({ 
                ...it, 
                costo_unitario: Number(art?.costo || it.costo_unitario || it.precioUnitario || 0),
                origin_budgetId: String(b.presupuesto_id || b.id),
                isManual: false // Marcar como auto-sincronizado
              });
            });
          });

          const ordersForDate = (data.orders || []).filter((o: any) => String(o.fecha).split(' ')[0] === targetDate);
          const allProviders = new Set([...budgetItemsByProv.keys(), ...ordersForDate.map(o => (o.proveedor || "").trim().toUpperCase())]);

          const savePromises = [];
          for (const provName of allProviders) {
            const existingOrder = ordersForDate.find(o => (o.proveedor || "").trim().toUpperCase() === provName);
            let manualItems: any[] = [];
            
            if (existingOrder) {
              const oItems = Array.isArray(existingOrder.items) ? existingOrder.items : JSON.parse(existingOrder.items || '[]');
              // PRESERVAR ÍTEMS MANUALES: Son aquellos marcados con isManual: true
              manualItems = oItems.filter((it: any) => it.isManual === true);
            }

            const budgetItems = budgetItemsByProv.get(provName) || [];
            const mergedMap = new Map();
            
            budgetItems.forEach(it => {
              const artIdStr = it.articleId ? String(it.articleId) : null;
              const key = artIdStr ? `id_${artIdStr}` : `desc_${it.descripcion.trim().toUpperCase()}`;
              if (mergedMap.has(key)) {
                const ex = mergedMap.get(key);
                ex.cantidad = Number(ex.cantidad) + Number(it.cantidad);
                const b1 = (it.bultos === '' || it.bultos === null) ? 0 : Number(it.bultos);
                const b2 = (ex.bultos === '' || ex.bultos === null) ? 0 : Number(ex.bultos);
                ex.bultos = (b1 + b2) || '';
                ex.total_costo = Math.round(ex.cantidad * Number(ex.costo_unitario) * 100) / 100;
              } else {
                mergedMap.set(key, { ...it, cantidad: Number(it.cantidad), total_costo: Math.round(Number(it.cantidad) * Number(it.costo_unitario) * 100) / 100 });
              }
            });

            // Combinar sincronizados con manuales preservados
            let finalItems = [...Array.from(mergedMap.values()).filter(it => Number(it.cantidad) !== 0), ...manualItems];
            
            // APLICAR ORDENAMIENTO ESTRICTO
            finalItems = sortOrderItems(finalItems);
            
            const finalTotal = Math.round(finalItems.reduce((s, i) => s + (Number(i.total_costo) || 0), 0) * 100) / 100;

            if (finalItems.length === 0) {
              if (existingOrder) savePromises.push(safeFetch(`${API_URL}?action=delete&table=pedidos&id=${existingOrder.id}&admin_id=${session.admin_id}`));
            } else {
              const provObj = data.providers.find((p: any) => (p.razon_social || "").trim().toUpperCase() === provName);
              const orderPayload = {
                id: existingOrder?.id || null,
                admin_id: session.admin_id,
                proveedor: provObj ? provObj.razon_social : provName,
                proveedor_id: provObj?.id || null,
                fecha: targetDate,
                estado: existingOrder?.estado || 'A Pagar',
                items: finalItems,
                total: finalTotal,
                proveedor_direccion: provObj?.direccion || existingOrder?.proveedor_direccion || "",
                proveedor_telefono: provObj?.telefono || existingOrder?.proveedor_telefono || "",
                proveedor_localidad: provObj?.localidad || existingOrder?.proveedor_localidad || ""
              };
              savePromises.push(safeFetch(`${API_URL}?action=save&table=pedidos&admin_id=${session.admin_id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify(orderPayload)
              }));
            }
          }
          await Promise.all(savePromises);
        };

        await syncOrdersForSpecificDate(newDate);
        if (oldDate && oldDate !== newDate) await syncOrdersForSpecificDate(oldDate);
      }

      setIsCreating(false); 
      setEditingItem(null);
      addToast("Operación finalizada");
      await syncData(); 
    } catch (e: any) { 
      addToast(e.message, "error"); 
    } finally { 
      setIsSyncing(false); 
    }
  };

  const handleMassivePriceUpdate = async (params: any) => {
    if (!session?.admin_id) return;
    setIsSyncing(true);
    const now = getArgentinaDateTime();
    try {
      for (const id of params.articleIds) {
        const art = data.articles.find((a: any) => String(a.id) === String(id));
        if (!art) continue;
        let newCosto = Number(art.costo);
        let newVenta = Number(art.precio_venta);
        const margin = Number(art.porcentaje) || 0;
        const val = params.value;
        if (params.method === 'porcentaje') {
          const factor = params.type === 'aumento' ? (1 + val / 100) : (1 - val / 100);
          if (params.target === 'costo') {
            newCosto = Number(art.costo) * factor;
            newVenta = newCosto * (1 + margin / 100);
          } else if (params.target === 'precio_venta') {
            newVenta = Number(art.precio_venta) * factor;
          } else {
            newCosto = Number(art.costo) * factor;
            newVenta = Number(art.precio_venta) * factor;
          }
        } else {
          newCosto = val;
          newVenta = Math.round(val * (1 + margin / 100));
        }
        await safeFetch(`${API_URL}?action=save&table=articulos&admin_id=${session.admin_id}`, { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify({ ...art, costo: newCosto, precio_venta: newVenta, fecha_modificacion: now }) 
        });
      }
      addToast("Precios actualizados masivamente");
      setIsUpdatingPrices(false);
      await syncData();
    } catch (e: any) { addToast(e.message, "error"); } finally { setIsSyncing(false); }
  };

  const handleDelete = async (table: string, id: any) => {
    if (!session?.admin_id || !id) return;
    setConfirmModal({
      isOpen: true,
      title: 'Confirmar Eliminación',
      message: '¿Está completamente seguro de eliminar este registro? Esta acción no se puede deshacer.',
      onConfirm: async () => {
        setIsSyncing(true);
        try {
          if (table === 'presupuestos' || table === 'presupuesto') {
            let localOrders = [...data.orders].map(o => {
              let items = [];
              try { items = typeof o.items === 'string' ? JSON.parse(o.items) : (Array.isArray(o.items) ? o.items : []); } catch(e) {}
              return { ...o, items };
            });
            for (const order of localOrders) {
              const remainingItems = order.items.filter((it: any) => String(it.origin_budgetId) !== String(id));
              if (remainingItems.length !== order.items.length) {
                if (remainingItems.length === 0) {
                  await safeFetch(`${API_URL}?action=delete&table=pedidos&id=${order.id}&admin_id=${session.admin_id}`);
                } else {
                  const newTotal = remainingItems.reduce((sum: number, i: any) => sum + (Number(i.total_costo) || 0), 0);
                  await safeFetch(`${API_URL}?action=save&table=pedidos&admin_id=${session.admin_id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...order, items: remainingItems, total: Math.round(newTotal * 100) / 100 }) });
                }
              }
            }
          }
          const result = await safeFetch(`${API_URL}?action=delete&table=${table}&id=${id}&admin_id=${session.admin_id}`);
          if (result.error) throw new Error(result.error);
          addToast("Eliminado correctamente");
          await syncData();
        } catch (e: any) { 
          addToast(e.message, "error"); 
        } finally { 
          setIsSyncing(false); 
          setConfirmModal(null); 
        }
      }
    });
  };

  const handleLogout = () => { sessionStorage.removeItem('gestor_mas_session'); setSession(null); };

  if (isAuthChecking) return <div className="h-screen w-full flex items-center justify-center bg-[#F3CF7A]"><Loader2 className="animate-spin text-emerald-700" size={64} /></div>;
  if (!session) return <LoginForm onLoginSuccess={(u) => { sessionStorage.setItem('gestor_mas_session', JSON.stringify(u)); setSession(u); }} />;

  return (
    <div className="h-screen w-full flex bg-[#F3CF7A] overflow-hidden">
      <Sidebar currentView={currentView} onChangeView={(v) => { setCurrentView(v); setCurrentPage(1); }} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} onLogout={handleLogout} />
      <main className="flex-1 flex flex-col min-w-0 h-full relative">
        <header className="h-14 lg:h-16 glass px-4 flex items-center justify-between z-40 border-b border-black/5 shrink-0 pt-safe">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-emerald-700 hover:bg-emerald-600/20 rounded-xl transition-all active:scale-95"><Menu size={20} /></button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg"><span className="text-white font-black text-sm">GM</span></div>
              <div className="flex flex-col"><h1 className="text-xs lg:text-sm font-black text-slate-900 truncate max-w-[150px] uppercase leading-none">{session.nombre}</h1><span className="text-[8px] font-black text-emerald-700 uppercase">{session.rol}</span></div>
            </div>
          </div>
          <div className="flex items-center gap-2"><button onClick={() => syncData()} className={`p-2 bg-white rounded-xl shadow-sm ${isSyncing ? 'animate-spin' : ''}`}><RefreshCw size={16} /></button><button onClick={handleLogout} className="p-2 bg-white rounded-xl shadow-sm text-rose-600"><LogOut size={16} /></button></div>
        </header>

        <div className="flex-1 overflow-y-auto p-2 lg:p-6 pb-24 lg:pb-6 scrollbar-hide">
          <div className="max-w-7xl mx-auto">
            {isCreating || editingItem !== null ? (
              <>
                 {currentView === ViewState.ARTICULOS && <ArticleForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('articulos', p)} providers={data.providers} articles={data.articles} addToast={addToast} />}
                 {currentView === ViewState.CLIENTES_MANTENIMIENTO && <ClientForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('clientes', p)} agents={data.agents} transporters={data.transporters} addToast={addToast} />}
                 {currentView === ViewState.VENTAS && <InvoiceFormSimple onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('presupuestos', p)} nextId={data.budgets.length + 1} clients={data.clients} articles={data.articles} agents={data.agents} addToast={addToast} />}
                 {currentView === ViewState.PEDIDOS && <SupplierOrderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('pedidos', p)} articles={data.articles} providers={data.providers} addToast={addToast} />}
                 {currentView === ViewState.PROVEEDORES && <ProviderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('proveedores', p)} addToast={addToast} />}
                 {currentView === ViewState.AGENTE_MANTENIMIENTO && <AgentForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('agentes', p)} addToast={addToast} />}
                 {currentView === ViewState.TRANSPORTISTA && <TransporterForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('transportistas', p)} addToast={addToast} />}
                 {currentView === ViewState.USUARIOS && <UserForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('usuarios', p)} addToast={addToast} />}
              </>
            ) : (
              <>
                {currentView === ViewState.PANEL && <Dashboard budgets={data.budgets} orders={data.orders} clients={data.clients} userName={session.nombre} userRole={session.rol} onNavigateToFollowUp={() => setCurrentView(ViewState.CLIENTES_SEGUIMIENTO)} />}
                {currentView === ViewState.ARTICULOS && (
                  <>
                    <GenericTable title="Inventario" columns={['Detalle', 'Categoría', 'Costo', 'Venta', 'Porcentaje', 'Fecha Modificación']} data={data.articles} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('articulos', it.id)} enableDateFilter={false} showSearch={true} searchTerm={inventorySearchTerm} onSearchChange={setInventorySearchTerm} currentPage={currentPage} onPageChange={setCurrentPage} afterAddContent={<><button onClick={() => setIsScanningSearch(true)} className="h-11 px-4 bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow-xl active:scale-90 transition-all shrink-0"><Camera size={18} /></button><button onClick={() => setIsUpdatingPrices(true)} className="h-11 px-4 bg-slate-900 text-emerald-400 rounded-xl flex items-center justify-center shadow-xl active:scale-90 transition-all shrink-0"><TrendingUp size={18} /></button></>} />
                    {isScanningSearch && <BarcodeScanner onScan={(code) => { setInventorySearchTerm(code); setIsScanningSearch(false); }} onClose={() => setIsScanningSearch(false)} />}
                    {isUpdatingPrices && <PriceUpdatePanel onCancel={() => setIsUpdatingPrices(false)} onApply={handleMassivePriceUpdate} articles={data.articles} providers={data.providers} addToast={addToast} />}
                  </>
                )}
                {currentView === ViewState.VENTAS && (
                  <GenericTable title="Ventas y Presupuestos" columns={['Nombre Comercial', 'Dirección', 'Teléfono', 'Localidad', 'Importe Total', 'Fecha de Modificación', 'Estado']} data={data.budgets.filter((b: any) => String(b.fecha || '').split(' ')[0] === selectedVentaDate)} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('presupuestos', it.presupuesto_id || it.id)} enableDateFilter={true} selectedDate={selectedVentaDate} onDateChange={setSelectedVentaDate} enableSelection={true} selectedIds={selectedBudgetIds} onSelectionChange={setSelectedBudgetIds} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} beforeDateContent={<div className="bg-white/10 px-4 py-2 rounded-xl border border-white/10 backdrop-blur-md flex flex-col items-center justify-center min-w-[100px] mr-2"><span className="text-[7px] font-black uppercase tracking-widest opacity-60">Total Día</span><span className="text-[10px] font-black">$ {formatCurrency(totalVentasDia)}</span></div>} afterAddContent={selectedBudgetIds.length > 0 && (<button onClick={() => { const selectedSales = data.budgets.filter((b: any) => selectedBudgetIds.includes(b.presupuesto_id || b.id)); generateSalesPDF(selectedSales, { companyData: data.empresa?.[0], printOnly: true }); }} className="h-11 w-11 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-xl active:scale-95 transition-all" title="Imprimir Selección"><Printer size={18} /></button>)} />
                )}
                {currentView === ViewState.PEDIDOS && (
                  <GenericTable title="Pedidos Compra" columns={['Nombre', 'Dirección', 'Total', 'Fecha', 'Estado']} data={data.orders.filter((o: any) => String(o.fecha || '').split(' ')[0] === selectedOrderDate)} onEdit={setEditingItem} onDelete={(it) => handleDelete('pedidos', it.id)} enableDateFilter={true} selectedDate={selectedOrderDate} onDateChange={setSelectedOrderDate} showSearch={true} enableSelection={true} selectedIds={selectedOrderIds} onSelectionChange={setSelectedOrderIds} currentPage={currentPage} onPageChange={setCurrentPage} beforeDateContent={<div className="bg-white/10 px-4 py-2 rounded-xl border border-white/10 backdrop-blur-md flex flex-col items-center justify-center min-w-[100px] mr-2"><span className="text-[7px] font-black uppercase tracking-widest opacity-60">Total Día</span><span className="text-[10px] font-black">$ {formatCurrency(totalPedidosDia)}</span></div>} afterAddContent={selectedOrderIds.length > 0 && (<button onClick={() => { const selectedOrders = data.orders.filter((o: any) => selectedOrderIds.includes(o.id)); generateOrderPDF(selectedOrders, { companyData: data.empresa?.[0], printOnly: true }); }} className="h-11 w-11 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-xl active:scale-95 transition-all" title="Imprimir Selección"><Printer size={18} /></button>)} />
                )}
                {currentView === ViewState.CLIENTES_MANTENIMIENTO && <GenericTable title="Cartera de Clientes" columns={['Nombre Comercial', 'Dirección', 'Teléfono', 'Localidad', 'Fecha']} data={data.clients} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('clientes', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.CLIENTES_SEGUIMIENTO && <ClientFollowUpView clients={data.clients} budgets={data.budgets} session={session} addToast={addToast} />}
                {currentView === ViewState.PROVEEDORES && <GenericTable title="Proveedores" columns={['Nombre', 'Dirección', 'Teléfono', 'Localidad', 'Forma de Pago']} data={data.providers} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('proveedores', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.AGENTE_MANTENIMIENTO && <GenericTable title="Agentes" columns={['Nombre', 'Zona', 'Comision']} data={data.agents} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('agentes', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.TRANSPORTISTA && <GenericTable title="Transportistas" columns={['Empresa', 'Telefono', 'Patente']} data={data.transporters} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('transportistas', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.USUARIOS && <UserForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('usuarios', p)} addToast={addToast} />}
                {currentView === ViewState.CAJA && <CajaView budgets={data.budgets} addToast={addToast} />}
                {currentView === ViewState.ESTADISTICAS && <StatisticsView budgets={data.budgets} articles={data.articles} orders={data.orders} clients={data.clients} providers={data.providers} />}
                {currentView === ViewState.AGENTE && <AiAssistant businessData={data} />}
                {currentView === ViewState.EMPRESA && <CompanyForm session={session} addToast={addToast} />}
                {currentView === ViewState.LIQUIDACION && <SettlementView agents={data.agents} clients={data.clients} sales={data.budgets} />}
              </>
            )}
          </div>
        </div>
      </main>

      <ConfirmDialog 
        isOpen={!!confirmModal}
        title={confirmModal?.title || ''}
        message={confirmModal?.message || ''}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />

      <div className="fixed bottom-24 lg:bottom-8 right-4 lg:right-8 z-[1000] flex flex-col gap-2">
        {toasts.map(t => (
          <div key={t.id} className={`px-6 py-3 rounded-2xl shadow-2xl text-white font-black text-xs uppercase tracking-widest animate-m3-sheet ${t.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'}`}>
            {t.message}
          </div>
        ))}
      </div>
      <BottomNav currentView={currentView} onChangeView={setCurrentView} />
    </div>
  );
};

export default App;