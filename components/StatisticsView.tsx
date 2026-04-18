import React, { useMemo, memo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Legend, AreaChart, Area, Cell
} from 'recharts';
import { 
  Users, Truck, TrendingUp, ShoppingBag, 
  DollarSign, Calendar, ArrowUpRight, ArrowDownRight
} from 'lucide-react';

const fN = (val: number) => val.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const StatWidget = memo(({ title, value, subValue, subLabel, icon: Icon, colorClass, trend }: any) => (
  <div className={`p-6 rounded-[2.5rem] bg-white shadow-xl border border-black/5 flex flex-col relative overflow-hidden transition-all hover:scale-[1.02]`}>
    <div className="flex justify-between items-start mb-4 relative z-10">
      <div className={`p-3 rounded-2xl ${colorClass} text-white shadow-lg`}>
        <Icon size={24} />
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-lg ${trend >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
          {trend >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {Math.abs(trend).toFixed(1)}%
        </div>
      )}
    </div>
    <div className="relative z-10">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</p>
      <h3 className="text-2xl font-black text-slate-800 tracking-tighter">{value}</h3>
      {subValue !== undefined && (
        <p className="mt-2 text-[9px] font-bold text-slate-400 uppercase tracking-tight">
          {subLabel}: <span className="text-slate-600">{subValue}</span>
        </p>
      )}
    </div>
    <Icon size={80} className="absolute -right-4 -bottom-4 opacity-[0.03] text-slate-900 transform rotate-12" />
  </div>
));

const StatisticsView: React.FC<any> = ({ clients = [], articles = [], budgets = [], orders = [] }) => {
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const stats = useMemo(() => {
    // Inicializar datos mensuales
    const monthlyData = Array(12).fill(0).map((_, i) => ({
      name: monthNames[i],
      ventas: 0,
      compras: 0,
      utilidad: 0
    }));

    let totalVentasMes = 0;
    let totalVentasMesAnterior = 0;
    let totalComprasMes = 0;
    let totalComprasMesAnterior = 0;

    // Procesar Ventas (Presupuestos)
    budgets.forEach((b: any) => {
      if (b.estado === 'Anulado' || !b.fecha) return;
      const date = new Date(b.fecha + 'T00:00:00');
      const m = date.getMonth();
      const y = date.getFullYear();
      const total = Number(b.total) || 0;

      if (y === currentYear) {
        monthlyData[m].ventas += total;
        monthlyData[m].utilidad += total;
        if (m === currentMonth) totalVentasMes += total;
      } else if (y === currentYear - 1 && m === currentMonth) {
        // Opcional: comparación con mismo mes año anterior o mes calendario anterior
      }

      // Comparación con mes anterior cronológico
      const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
      if (y === prevMonthDate.getFullYear() && m === prevMonthDate.getMonth()) {
        totalVentasMesAnterior += total;
      }
    });

    // Procesar Compras (Pedidos)
    orders.forEach((o: any) => {
      if (o.estado === 'Anulado' || !o.fecha) return;
      const date = new Date(o.fecha + 'T00:00:00');
      const m = date.getMonth();
      const y = date.getFullYear();
      const total = Number(o.total) || 0;

      if (y === currentYear) {
        monthlyData[m].compras += total;
        monthlyData[m].utilidad -= total;
        if (m === currentMonth) totalComprasMes += total;
      }

      const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
      if (y === prevMonthDate.getFullYear() && m === prevMonthDate.getMonth()) {
        totalComprasMesAnterior += total;
      }
    });

    const calcTrend = (curr: number, prev: number) => {
      if (prev === 0) return curr > 0 ? 100 : 0;
      return ((curr - prev) / prev) * 100;
    };

    return {
      monthlyData,
      totalVentasMes,
      totalVentasMesAnterior,
      totalComprasMes,
      totalComprasMesAnterior,
      ventasTrend: calcTrend(totalVentasMes, totalVentasMesAnterior),
      comprasTrend: calcTrend(totalComprasMes, totalComprasMesAnterior),
      utilidadMes: totalVentasMes - totalComprasMes,
      utilidadMesAnterior: totalVentasMesAnterior - totalComprasMesAnterior
    };
  }, [budgets, orders, currentMonth, currentYear]);

  return (
    <div className="space-y-8 animate-m3-sheet max-w-7xl mx-auto px-4 pb-32">
      {/* Widgets de Resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatWidget 
          title="Ventas del Mes" 
          value={`$${fN(stats.totalVentasMes)}`} 
          subLabel="Mes Anterior" 
          subValue={`$${fN(stats.totalVentasMesAnterior)}`} 
          icon={TrendingUp} 
          colorClass="bg-emerald-600" 
          trend={stats.ventasTrend}
        />
        <StatWidget 
          title="Compras del Mes" 
          value={`$${fN(stats.totalComprasMes)}`} 
          subLabel="Mes Anterior" 
          subValue={`$${fN(stats.totalComprasMesAnterior)}`} 
          icon={ShoppingBag} 
          colorClass="bg-blue-600" 
          trend={stats.comprasTrend}
        />
        <StatWidget 
          title="Cartera Clientes" 
          value={clients.length} 
          subLabel="Activos" 
          subValue={clients.filter((c:any) => c.estado !== 'Inactivo').length} 
          icon={Users} 
          colorClass="bg-indigo-600" 
        />
        <StatWidget 
          title="Utilidad Neta" 
          value={`$${fN(stats.utilidadMes)}`} 
          subLabel="Mes Anterior" 
          subValue={`$${fN(stats.utilidadMesAnterior)}`} 
          icon={DollarSign} 
          colorClass="bg-orange-600" 
          trend={calcTrend(stats.utilidadMes, stats.utilidadMesAnterior)}
        />
      </div>

      {/* Gráfico Comparativo Mensual */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[3rem] shadow-2xl border border-black/5">
          <div className="flex justify-between items-center mb-8">
            <h3 className="font-black text-slate-800 uppercase tracking-widest text-xs">Ventas vs Compras {currentYear}</h3>
            <div className="flex gap-4">
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-emerald-500 rounded-full"></div><span className="text-[9px] font-black text-slate-400 uppercase">Ventas</span></div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-500 rounded-full"></div><span className="text-[9px] font-black text-slate-400 uppercase">Compras</span></div>
            </div>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} tickFormatter={(v) => `$${v/1000}k`} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}} 
                  contentStyle={{borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 50px rgba(0,0,0,0.1)', padding: '15px'}}
                  itemStyle={{fontSize: '11px', fontWeight: '900', textTransform: 'uppercase'}}
                />
                <Bar dataKey="ventas" fill="#10b981" radius={[6, 6, 0, 0]} barSize={20} />
                <Bar dataKey="compras" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[3rem] shadow-2xl border border-black/5">
          <h3 className="font-black text-slate-800 uppercase tracking-widest text-xs mb-8">Tendencia de Utilidad</h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorUtil" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} tickFormatter={(v) => `$${v/1000}k`} />
                <Tooltip 
                  contentStyle={{borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 50px rgba(0,0,0,0.1)', padding: '15px'}}
                />
                <Area type="monotone" dataKey="utilidad" stroke="#f59e0b" strokeWidth={4} fillOpacity={1} fill="url(#colorUtil)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(StatisticsView);