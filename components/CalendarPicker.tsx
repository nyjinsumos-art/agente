"use client";

import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, X } from 'lucide-react';

interface CalendarPickerProps {
  value: string;
  onChange: (date: string) => void;
}

const CalendarPicker: React.FC<CalendarPickerProps> = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Parsear la fecha actual o usar hoy
  const [viewDate, setViewDate] = useState(() => {
    if (!value) return new Date();
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => {
    let day = new Date(year, month, 1).getDay();
    // Ajustar para que Lunes sea 0 (0=Dom, 1=Lun... -> 0=Lun, 6=Dom)
    return day === 0 ? 6 : day - 1;
  };

  const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const weekDays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

  const handleDateSelect = (day: number) => {
    const selected = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    const yyyy = selected.getFullYear();
    const mm = String(selected.getMonth() + 1).padStart(2, '0');
    const dd = String(selected.getDate()).padStart(2, '0');
    onChange(`${yyyy}-${mm}-${dd}`);
    setIsOpen(false);
  };

  const changeMonth = (offset: number) => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1));
  };

  const renderDays = () => {
    const days = [];
    const totalDays = daysInMonth(viewDate.getFullYear(), viewDate.getMonth());
    const startOffset = firstDayOfMonth(viewDate.getFullYear(), viewDate.getMonth());
    
    // Espacios vacíos para el inicio de mes
    for (let i = 0; i < startOffset; i++) {
      days.push(<div key={`empty-${i}`} className="h-9 w-9" />);
    }
    
    // Días del mes
    const currentSelectedDate = value ? value.split('-').map(Number) : null;
    
    for (let d = 1; d <= totalDays; d++) {
      const isSelected = currentSelectedDate && 
                        currentSelectedDate[0] === viewDate.getFullYear() && 
                        currentSelectedDate[1] === viewDate.getMonth() + 1 && 
                        currentSelectedDate[2] === d;
      
      days.push(
        <button
          key={d}
          onClick={() => handleDateSelect(d)}
          className={`h-9 w-9 rounded-xl text-[11px] font-black transition-all active:scale-90 ${isSelected ? 'bg-emerald-600 text-white shadow-lg' : 'hover:bg-emerald-50 text-slate-700'}`}
        >
          {d}
        </button>
      );
    }
    return days;
  };

  const formatDateLabel = (isoDate: string) => {
    if (!isoDate) return "Seleccionar...";
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  };

  return (
    <div className="relative" ref={containerRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full pl-9 pr-3 py-2.5 bg-black/20 border border-white/10 rounded-xl font-black text-[11px] outline-none text-white uppercase flex items-center gap-2"
      >
        <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-300" size={16} />
        {formatDateLabel(value)}
      </button>

      {isOpen && (
        <div className="absolute top-full mt-2 right-0 z-[200] bg-white rounded-[2rem] shadow-2xl border border-black/5 p-5 w-72 animate-m3-sheet">
          <div className="flex justify-between items-center mb-4">
            <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400"><ChevronLeft size={18}/></button>
            <span className="text-[10px] font-black uppercase text-slate-800 tracking-widest">{monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}</span>
            <button onClick={() => changeMonth(1)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400"><ChevronRight size={18}/></button>
          </div>
          
          <div className="grid grid-cols-7 mb-2">
            {weekDays.map(d => (
              <div key={d} className="h-8 flex items-center justify-center text-[8px] font-black text-emerald-600 uppercase opacity-60">{d}</div>
            ))}
          </div>
          
          <div className="grid grid-cols-7 gap-1">
            {renderDays()}
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarPicker;