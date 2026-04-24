import jsPDF from 'jspdf';

const formatDateDDMMYYYY = (dateStr: string) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = date.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

const formatN = (num: any, decimals = 2) => {
  const n = Number(num) || 0;
  return n.toLocaleString('es-AR', { 
    minimumFractionDigits: decimals, 
    maximumFractionDigits: decimals,
    useGrouping: true 
  });
};

export const generateSalesPDF = (saleOrSales: any | any[], options: { printOnly?: boolean, companyData?: any } = {}) => {
  const salesArray = Array.isArray(saleOrSales) ? saleOrSales : [saleOrSales];
  if (salesArray.length === 0) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const { companyData } = options;
  const MARGIN = 5;
  const PAGE_WIDTH = 210;
  const CONTENT_WIDTH = PAGE_WIDTH - (MARGIN * 2);
  const EMERALD_DARK = '#059669'; 
  const EMERALD_LIGHT = '#F0FDF4'; 
  const TEXT_BLACK = '#000000';
  const FIXED_ROWS = 20; 
  const FOOTER_Y = 297 - MARGIN - 20; 

  const drawRoundedRect = (d: jsPDF, x: number, y: number, w: number, h: number, radius: number = 3, style: string = 'D') => {
    d.roundedRect(x, y, w, h, radius, radius, style);
  };

  const drawHeader = (d: jsPDF, sale: any, startY: number) => {
    let y = startY;
    
    // Cuadro Empresa
    const headerH = 30; 
    d.setFillColor(EMERALD_DARK);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, headerH, 4, 'F');
    d.setTextColor(255, 255, 255);
    d.setFontSize(16);
    d.setFont('helvetica', 'bold');
    d.text((companyData?.nombre || "DISTRIBUIDORA JM").toUpperCase(), MARGIN + 6, y + 9);
    
    d.setFontSize(10);
    d.setFont('helvetica', 'normal');
    d.text(`TEL: ${companyData?.telefono || '11-4171-2007'}`, MARGIN + 6, y + 16);
    d.text(`LOC: ${(companyData?.localidad || 'C.A.B.A').toUpperCase()}`, MARGIN + 6, y + 22);

    d.setFontSize(13);
    d.setFont('helvetica', 'bold');
    d.text(`FECHA: ${formatDateDDMMYYYY(sale.fecha)}`, PAGE_WIDTH - MARGIN - 6, y + 9, { align: 'right' });
    d.text(`NRO: ${String(sale.numero || sale.presupuesto_id || '0').padStart(8, '0')}`, PAGE_WIDTH - MARGIN - 6, y + 16, { align: 'right' });
    d.text(`ESTADO: ${(sale.estado || 'PENDIENTE').toUpperCase()}`, PAGE_WIDTH - MARGIN - 6, y + 22, { align: 'right' });

    y += headerH + 1;

    // Cuadro Cliente
    const clientH = 22; 
    d.setDrawColor(EMERALD_DARK);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, clientH, 4, 'D');
    d.setTextColor(TEXT_BLACK);
    
    // Lógica corregida para ID de cliente: busca cliente_id o id (de la tabla clientes)
    const rawId = sale.cliente_id || sale.id || sale.id_cliente || '0';
    const clienteIdLabel = String(rawId).padStart(4, '0');
    
    d.setFont('helvetica', 'bold');
    d.setFontSize(10);
    d.text(`ID CLIENTE: ${clienteIdLabel}`, MARGIN + 5, y + 6);
    d.text(`TEL: ${sale.cliente_tel || sale.telefono || 'S/D'}`, PAGE_WIDTH - MARGIN - 5, y + 6, { align: 'right' });
    
    d.text(`NOMBRE: ${(sale.nombre_comercial || sale.cliente || 'CONSUMIDOR FINAL').toUpperCase()}`, MARGIN + 5, y + 11);
    d.text(`LOCALIDAD: ${(sale.cliente_localidad || sale.localidad || 'S/D').toUpperCase()}`, PAGE_WIDTH - MARGIN - 5, y + 11, { align: 'right' });
    d.text(`DIRECCIÓN: ${(sale.direccion || 'S/D').toUpperCase()}`, MARGIN + 5, y + 17);
    d.text(`HORARIO: ${(sale.cliente_horario || sale.horario || 'S/D').toUpperCase()}`, PAGE_WIDTH - MARGIN - 5, y + 17, { align: 'right' });

    y += clientH + 1;

    // Cuadro Agente
    const agentH = 9;
    d.setFillColor(EMERALD_LIGHT);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, agentH, 2, 'F');
    d.setFontSize(10);
    d.text(`AGENTE: ${(sale.agente_nombre || 'SIN ASIGNAR').toUpperCase()}`, MARGIN + 5, y + 6);
    d.text(`TEL. AGENTE: ${sale.agente_tel || 'S/D'}`, PAGE_WIDTH - MARGIN - 5, y + 6, { align: 'right' });

    y += agentH + 1;

    // Encabezado Tabla
    const tableHeaderH = 8;
    d.setFillColor(EMERALD_DARK);
    d.rect(MARGIN, y, CONTENT_WIDTH, tableHeaderH, 'F');
    d.setTextColor(255, 255, 255);
    const colX = [MARGIN + 2, MARGIN + 120, MARGIN + 135, MARGIN + 150, MARGIN + 175];
    d.text("DETALLE", colX[0], y + 5.5);
    d.text("BULT", colX[1], y + 5.5);
    d.text("CANT", colX[2], y + 5.5);
    d.text("P. UNIT", colX[3], y + 5.5);
    d.text("TOTAL", colX[4], y + 5.5);

    return { y: y + tableHeaderH, colX };
  };

  salesArray.forEach((sale, idx) => {
    if (idx > 0) doc.addPage();
    let { y: currentY, colX } = drawHeader(doc, sale, MARGIN);
    const tableStartY = currentY;

    let items = [];
    try {
      items = typeof sale.items === 'string' ? JSON.parse(sale.items) : (sale.items || []);
    } catch(e) { items = []; }

    const rowH = (FOOTER_Y - tableStartY) / FIXED_ROWS;
    
    for (let i = 0; i < FIXED_ROWS; i++) {
      const rowY = tableStartY + (i * rowH);
      doc.setDrawColor(230);
      doc.line(MARGIN, rowY + rowH, PAGE_WIDTH - MARGIN, rowY + rowH);
      
      const item = items[i];
      if (item) {
        doc.setTextColor(TEXT_BLACK);
        doc.setFontSize(9);
        doc.text(String(item.descripcion || '').substring(0, 60).toUpperCase(), colX[0], rowY + (rowH/2) + 1.5);
        doc.text(String(item.bultos || '0'), colX[1] + 4, rowY + (rowH/2) + 1.5, { align: 'center' });
        doc.text(String(item.cantidad || '0'), colX[2] + 4, rowY + (rowH/2) + 1.5, { align: 'center' });
        doc.text(formatN(item.precioUnitario), colX[3] + 12, rowY + (rowH/2) + 1.5, { align: 'right' });
        doc.text(formatN(item.totalLinea), colX[4] + 18, rowY + (rowH/2) + 1.5, { align: 'right' });
      }
    }

    // Footer
    doc.setFillColor(EMERALD_DARK);
    drawRoundedRect(doc, MARGIN, FOOTER_Y, CONTENT_WIDTH, 18, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text(`TOTAL: $ ${formatN(sale.total)}`, PAGE_WIDTH - MARGIN - 8, FOOTER_Y + 11, { align: 'right' });
    doc.setFontSize(10);
    doc.text(`SUBTOTAL: $ ${formatN(items.reduce((a:number,b:any)=>a+(Number(b.totalLinea)||0),0))}`, MARGIN + 8, FOOTER_Y + 7);
    doc.text(`DESCUENTO: ${sale.descuento_global || 0}%`, MARGIN + 8, FOOTER_Y + 13);
  });

  if (options.printOnly) {
    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
  } else {
    doc.save(`COMPROBANTE_${Date.now()}.pdf`);
  }
};