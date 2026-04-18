import React, { useMemo, memo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LabelList
} from 'recharts';
import { 
  Users, Truck, TrendingUp, ShoppingBag, 
  Target, Package, DollarSign, Calendar
} from 'lucide-react';

const DAY_PALETTE = [
  '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', 
  '#f97316', '#6366f1', '#14b8a6', '#f43f5e', '#84cc16', '#a855f7', '#0ea5e9'
];

const fN = (val: number) => val.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const StatWidget = memo(({ title, value, subValue, subLabel, icon: Icon, gradient, borderShadow }: any) => (
  <div className={`p-6 rounded-[2.5rem] flex flex-col items-center justify-center text-center min-h-[180px] relative overflow-hidden transition-all hover:scale-[1.02] border-b-4 ${gradient} ${borderShadow} shadow-xl group`}>
    <div className="z-10 mb-4">
      <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-lg border border-white/30 mx-auto">
        <Icon size={24} className="text-white" />
      </div>
    </div>
    <div className="z-10 w-full">
      <p className="text-[10px] font-black text-white/70 uppercase tracking-widest mb-1">{title}</p>
      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tighter truncate">{value}</h3>
      {subValue !== undefined && (
        <div className="mt-2 pt-2 border-t border-white/10 w-full">
          <p className="text-[8px] font-black text-white/50 uppercase tracking-widest">{subLabel}</p>
          <p className="text-xs font-bold text-white/80 tracking-tight">{subValue}</p>
        </div>
      )}
    </div>
    <Icon size={80} className="absolute -right-4 -bottom-4 opacity-5 text-white transform rotate-12" />
  </div>
));

const StatisticsView: React.FC<any> = ({ clients = [], articles = [], budgets = [], orders = [] }) => {
  const monthNames = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  const today = new Date();
  const currentMonthStr = today.toISOString().slice(0, 7);
  
  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevMonthStr = prevMonthDate.toISOString().slice(0, 7);

  const stats = useMemo(() => {
    const months = Array(12).fill(0).map((_, i) => ({ 
      name: monthNames[i], 
      monthProfit: 0, 
      ...Object.fromEntries(Array.from({length: 31}, (_, d) => [`d${d+1}`, 0])),
      ...Object.fromEntries(Array.from({length: 31}, (_, d) => [`d${d+1}_real`, 0]))
    }));
    
    let vAcc = 0, vPrevAcc = 0, cAcc = 0, cPrevAcc = 0;

    // Procesar Ventas de forma eficiente
    budgets.forEach(b => {
      if (b.estado === 'Anulado' || !b.fecha) return;
      const parts = b.fecha.split('-');
      const mIdx = parseInt(parts[1]) - 1;
      const dNum = parseInt(parts[2]);
      const total = Number(b.total) || 0;

      if (mIdx >= 0 && mIdx < 12) {
        months[mIdx][`d${dNum}_real`] += total;
        months[mIdx].monthProfit += total;
      }
      
      if (b.fecha.startsWith(currentMonthStr)) vAcc += total;
      else if (b.fecha.startsWith(prevMonthStr)) vPrevAcc += total;
    });

    // Procesar Compras
    orders.forEach(o => {
      if (o.estado === 'Anulado' || !o.fecha) return;
      const parts = o.fecha.split('-');
      const mIdx = parseInt(parts[1]) - 1;
      const dNum = parseInt(parts[2]);
      const total = Number(o.total) || 0;

      if (mIdx >= 0 && mIdx < 12) {
        months[mIdx][`d${dNum}_real`] -= total;
        months[mIdx].monthProfit -= total;
      }
      
      if (o.fecha.startsWith(currentMonthStr)) cAcc += total;
      else if (o.fecha.startsWith(prevMonthStr)) cPrevAcc += total;
    });

    // Normalizar datos para el gráfico (escala logarítmica visual)
    months.forEach(m => {
      for (let d = 1; d <= 31; d++) {
        const real = m[`d${d}_real`];
        m[`d${d}`] = real !== 0 ? 5 + Math.log10(Math.abs(real) + 1) : 0;
      }
    });

    return { 
      chartData: months, 
      vAcc, vPrevAcc, cAcc, cPrevAcc,
      pAcc: vAcc - cAcc, pPrevAcc: vPrevAcc - cPrevAcc
    };
  }, [budgets, orders, currentMonthStr, prevMonthStr]);

  return (
    <div className="space-y-8 animate-m3-sheet max-w-7xl mx-auto px-4 pb-32">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatWidget title="Ventas Mes" value={`$${fN(stats.vAcc)}`} subLabel="Anterior" subValue={`$${fN(stats.vPrevAcc)}`} icon={TrendingUp} gradient="bg-emerald-600" borderShadow="border-emerald-800" />
        <StatWidget title="Compras Mes" value={`$${fN(stats.cAcc)}`} subLabel="Anterior" subValue={`$${fN(stats.cPrevAcc)}`} icon={ShoppingBag} gradient="bg-blue-600" borderShadow="border-blue-800" />
        <StatWidget title="Clientes" value={clients.length} icon={Users} gradient="bg-indigo-600" borderShadow="border-indigo-800" />
        <StatWidget title="Rentabilidad" value={`$${fN(stats.pAcc)}`} subLabel="Anterior" subValue={`$${fN(stats.pPrevAcc)}`} icon={DollarSign} gradient="bg-orange-600" borderShadow="border-orange-800" />
      </div>

      <div className="bg-white p-6 lg:p-10 rounded-[2.5rem] shadow-2xl border border-black/5">
        <h3 className="font-black text-slate-800 uppercase tracking-widest mb-8">Rentabilidad Diaria</h3>
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{fontSize: 10, fontWeight: 900}} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip cursor={{fill: 'transparent'}} content={({active, payload}) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-xl text-xs font-black">
                      <p className="uppercase mb-1">{data.name}</p>
                      <p className="text-emerald-400">NETO: $ {fN(data.monthProfit)}</p>
                    </div>
                  );
                }
                return null;
              }} />
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <Bar key={d} dataKey={`d${d}`} stackId="a" fill={DAY_PALETTE[(d - 1) % DAY_PALETTE.length]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default memo(StatisticsView);