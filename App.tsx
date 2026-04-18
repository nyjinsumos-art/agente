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

const getArgentinaDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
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

  const syncData = useCallback(async () => {
    if (!session?.admin_id || isSyncing) return;
    setIsSyncing(true);
    try {
      const res = await fetch(`${API_URL}?action=sync_all&admin_id=${session.admin_id}`);
      const result = await res.json();
      const mapped: any = {};
      Object.keys(result).forEach(k => mapped[k] = result[k].data || []);
      setData(mapped);
    } catch (e: any) { 
      addToast("Error de conexión con el servidor", "error"); 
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
      const res = await fetch(`${API_URL}?action=save&table=${table}&admin_id=${session.admin_id}`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ ...payload, admin_id: session.admin_id }) 
      });
      const result = await res.json();
      if (result.error) throw new Error(result.error);
      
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

  const handleDelete = async (table: string, id: any) => {
    if (!session?.admin_id || !id) return;
    setConfirmModal({
      isOpen: true,
      title: 'Confirmar Eliminación',
      message: '¿Está seguro de eliminar este registro?',
      onConfirm: async () => {
        setIsSyncing(true);
        try {
          await fetch(`${API_URL}?action=delete&table=${table}&id=${id}&admin_id=${session.admin_id}`);
          addToast("Eliminado correctamente");
          await syncData();
        } catch (e: any) {
          addToast("Error al eliminar", "error");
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
          <div className="flex items-center gap-2">
            {isSyncing && <Loader2 className="animate-spin text-emerald-600" size={16} />}
            <button onClick={() => syncData()} className="p-2 bg-white rounded-xl shadow-sm"><RefreshCw size={16} /></button>
            <button onClick={handleLogout} className="p-2 bg-white rounded-xl shadow-sm text-rose-600"><LogOut size={16} /></button>
          </div>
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
                  <GenericTable 
                    title="Inventario" 
                    columns={['Detalle', 'Categoría', 'Costo', 'Venta', 'Actualizado']} 
                    data={data.articles} 
                    onAdd={() => setIsCreating(true)} 
                    onEdit={setEditingItem} 
                    onDelete={(it) => handleDelete('articulos', it.id)} 
                    enableDateFilter={false} 
                    showSearch={true} 
                    searchTerm={inventorySearchTerm}
                    onSearchChange={setInventorySearchTerm}
                    currentPage={currentPage} 
                    onPageChange={setCurrentPage}
                  />
                )}
                {currentView === ViewState.VENTAS && (
                  <GenericTable 
                    title="Ventas" 
                    columns={['Nombre Comercial', 'Dirección', 'Importe Total', 'Estado']} 
                    data={data.budgets.filter((b: any) => String(b.fecha || '').split(' ')[0] === selectedVentaDate)} 
                    onAdd={() => setIsCreating(true)} 
                    onEdit={setEditingItem} 
                    onDelete={(it) => handleDelete('presupuestos', it.presupuesto_id || it.id)}
                    enableDateFilter={true} 
                    selectedDate={selectedVentaDate} 
                    onDateChange={setSelectedVentaDate} 
                    showSearch={true} 
                    currentPage={currentPage} 
                    onPageChange={setCurrentPage} 
                  />
                )}
                {currentView === ViewState.PEDIDOS && (
                  <GenericTable 
                    title="Pedidos Compra" 
                    columns={['Nombre', 'Total', 'Fecha', 'Estado']} 
                    data={data.orders.filter((o: any) => String(o.fecha || '').split(' ')[0] === selectedOrderDate)} 
                    onEdit={setEditingItem} 
                    onDelete={(it) => handleDelete('pedidos', it.id)}
                    enableDateFilter={true} 
                    selectedDate={selectedOrderDate} 
                    onDateChange={setSelectedOrderDate} 
                    showSearch={true} 
                    currentPage={currentPage} 
                    onPageChange={setCurrentPage} 
                  />
                )}
                {currentView === ViewState.CLIENTES_MANTENIMIENTO && <GenericTable title="Clientes" columns={['Nombre Comercial', 'Dirección', 'Teléfono', 'Localidad']} data={data.clients} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('clientes', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.CLIENTES_SEGUIMIENTO && <ClientFollowUpView clients={data.clients} budgets={data.budgets} session={session} addToast={addToast} />}
                {currentView === ViewState.PROVEEDORES && <GenericTable title="Proveedores" columns={['Nombre', 'Dirección', 'Teléfono']} data={data.providers} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('proveedores', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.AGENTE_MANTENIMIENTO && <GenericTable title="Agentes" columns={['Nombre', 'Zona', 'Comision']} data={data.agents} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('agentes', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.TRANSPORTISTA && <GenericTable title="Transportistas" columns={['Empresa', 'Telefono', 'Patente']} data={data.transporters} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('transportistas', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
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
        onCancel={confirmModal?.onCancel || (() => setConfirmModal(null))}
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