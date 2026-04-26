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

export const generateSalesPDF = (saleOrSales: any | any[], options: { printOnly?: boolean, companyData?: any, clients?: any[] } = {}) => {
  const salesArray = Array.isArray(saleOrSales) ? saleOrSales : [saleOrSales];
  if (salesArray.length === 0) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const { companyData, clients = [] } = options;
  const MARGIN = 5;
  const PAGE_WIDTH = 210;
  const PAGE_HEIGHT = 297;
  const CONTENT_WIDTH = PAGE_WIDTH - (MARGIN * 2);
  const EMERALD_DARK = '#059669'; 
  const EMERALD_LIGHT = '#F0FDF4'; 
  const TEXT_BLACK = '#000000';
  const FIXED_ROWS = 25; 
  const FOOTER_HEIGHT = 20;
  const FOOTER_Y = PAGE_HEIGHT - MARGIN - FOOTER_HEIGHT; 

  const drawRoundedRect = (d: jsPDF, x: number, y: number, w: number, h: number, radius: number = 3, style: string = 'D') => {
    d.roundedRect(x, y, w, h, radius, radius, style);
  };

  const drawHeader = (d: jsPDF, sale: any, startY: number) => {
    let y = startY;
    
    const headerH = 30; 
    d.setFillColor(EMERALD_DARK);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, headerH, 4, 'F');
    d.setTextColor(255, 255, 255);
    d.setFontSize(16);
    d.setFont('times', 'bold');
    d.text((companyData?.nombre || "DISTRIBUIDORA JM").toUpperCase(), MARGIN + 6, y + 9);
    
    d.setFontSize(11);
    d.setFont('times', 'normal');
    d.text(`TEL: ${companyData?.telefono || '11-4171-2007'}`, MARGIN + 6, y + 16);
    d.text(`LOC: ${(companyData?.localidad || 'C.A.B.A').toUpperCase()}`, MARGIN + 6, y + 22);

    d.setFontSize(14);
    d.setFont('times', 'bold');
    d.text(`FECHA: ${formatDateDDMMYYYY(sale.fecha)}`, PAGE_WIDTH - MARGIN - 6, y + 9, { align: 'right' });
    d.text(`NRO: ${String(sale.numero || sale.presupuesto_id || sale.id || '0').padStart(8, '0')}`, PAGE_WIDTH - MARGIN - 6, y + 16, { align: 'right' });
    d.text(`ESTADO: ${(sale.estado || 'PENDIENTE').toUpperCase()}`, PAGE_WIDTH - MARGIN - 6, y + 22, { align: 'right' });

    y += headerH + 0.5;

    const clientH = 22; 
    d.setDrawColor(EMERALD_DARK);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, clientH, 4, 'D');
    d.setTextColor(TEXT_BLACK);
    d.setFont('times', 'bold');
    d.setFontSize(12);
    
    // Búsqueda del ID real del cliente en la tabla maestra
    let realClientId = sale.cliente_id;
    if (clients.length > 0) {
      const clientName = (sale.nombre_comercial || sale.cliente || "").trim().toUpperCase();
      const found = clients.find((c: any) => 
        (c.razon_social || "").trim().toUpperCase() === clientName ||
        (c.nombre_comercial || "").trim().toUpperCase() === clientName ||
        String(c.id) === String(sale.cliente_id)
      );
      if (found) realClientId = found.id;
    }

    const clienteIdLabel = String(realClientId || '0').padStart(4, '0');
    
    d.text(`ID CLIENTE: ${clienteIdLabel}`, MARGIN + 5, y + 6.5);
    d.text(`TEL: ${sale.cliente_tel || sale.telefono || 'S/D'}`, PAGE_WIDTH - MARGIN - 5, y + 6.5, { align: 'right' });
    
    d.text(`NOMBRE: ${(sale.nombre_comercial || sale.cliente || 'CONSUMIDOR FINAL').toUpperCase()}`, MARGIN + 5, y + 12);
    d.text(`LOCALIDAD: ${(sale.cliente_localidad || sale.localidad || 'S/D').toUpperCase()}`, PAGE_WIDTH - MARGIN - 5, y + 12, { align: 'right' });
    d.text(`DIRECCIÓN: ${(sale.direccion || 'S/D').toUpperCase()}`, MARGIN + 5, y + 18);
    d.text(`HORARIO: ${(sale.cliente_horario || sale.horario || 'S/D').toUpperCase()}`, PAGE_WIDTH - MARGIN - 5, y + 18, { align: 'right' });

    y += clientH + 0.5;

    // SECCIÓN DE LOGÍSTICA (UNA SOLA LÍNEA)
    const agentH = 8;
    d.setFillColor(EMERALD_LIGHT);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, agentH, 2, 'F');
    d.setFontSize(12);
    d.setTextColor(TEXT_BLACK);
    d.setFont('times', 'bold');
    
    const agenteInfo = `AGENTE: ${(sale.agente_nombre || sale.agente || 'S/A').toUpperCase()}`;
    const telInfo = `TEL: ${sale.agente_tel || sale.agenteTel || 'S/D'}`;
    const transpInfo = `TRANSP: ${(sale.transportista_nombre || sale.transportista || 'REPARTO PROPIO').toUpperCase()}`;
    
    d.text(`${agenteInfo}                ${telInfo}                  ${transpInfo}`, MARGIN + 5, y + 5.5);

    y += agentH + 0.5;

    const tableHeaderH = 9;
    d.setFillColor(EMERALD_DARK);
    d.rect(MARGIN, y, CONTENT_WIDTH, tableHeaderH, 'F');
    d.setTextColor(255, 255, 255);
    // Posiciones de columnas para líneas verticales
    const colPos = [MARGIN, MARGIN + 118, MARGIN + 130, MARGIN + 142, MARGIN + 164, MARGIN + 178, PAGE_WIDTH - MARGIN];
    
    d.text("                  DETALLE", colPos[0] + 2, y + 6);
    d.text("BLT", colPos[1] + 1, y + 6);
    d.text("CAN", colPos[2] + 1, y + 6);
    d.text("  P.UNIT", colPos[3] + 1, y + 6);
    d.text("   D %", colPos[4] + 1, y + 6);
    d.text(" TOTAL", colPos[5] + 1, y + 6);

    return { y: y + tableHeaderH, colPos };
  };

  const drawFooter = (d: jsPDF, sale: any, items: any[]) => {
    d.setFillColor(EMERALD_DARK);
    drawRoundedRect(d, MARGIN, FOOTER_Y, CONTENT_WIDTH, FOOTER_HEIGHT, 4, 'F');
    d.setTextColor(255, 255, 255);

    const subtotalVal = items.reduce((a, b) => a + (Number(b.totalLinea) || 0), 0);
    const descuentoPct = Number(sale.descuento_global) || 0;
    const descuentoVal = subtotalVal * (descuentoPct / 100);

    d.setFontSize(20);
    d.text(`TOTAL: $ ${formatN(sale.total)}`, PAGE_WIDTH - MARGIN - 8, FOOTER_Y + 11, { align: 'right' });
    d.setFontSize(17);
    d.text(`SUBTOTAL: $ ${formatN(subtotalVal)}`, MARGIN + 8, FOOTER_Y + 8);
    d.text(`DESCUENTO DE ${descuentoPct}% - $ ${formatN(descuentoVal)}`, MARGIN + 8, FOOTER_Y + 15);
  };

  salesArray.forEach((sale, idx) => {
    if (idx > 0) doc.addPage();
    let { y: currentY, colPos } = drawHeader(doc, sale, MARGIN);
    const tableStartY = currentY;

    let items = [];
    try {
      items = typeof sale.items === 'string' ? JSON.parse(sale.items) : (sale.items || []);
    } catch(e) { items = []; }

    const tableEndY = FOOTER_Y - 0.5;
    const rowH = (tableEndY - tableStartY) / FIXED_ROWS;
    
    // Dibujar líneas verticales
    doc.setDrawColor(EMERALD_DARK);
    doc.setLineWidth(0.2);
    colPos.forEach(x => {
      doc.line(x, tableStartY, x, tableEndY);
    });

    for (let i = 0; i < FIXED_ROWS; i++) {
      const rowY = tableStartY + (i * rowH);
      
      // Dibujar línea horizontal debajo de cada fila
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.5);
      doc.line(MARGIN, rowY + rowH, PAGE_WIDTH - MARGIN, rowY + rowH);
      
      const item = items[i];
      if (item) {
        doc.setTextColor(TEXT_BLACK);
        doc.setFontSize(12);
        doc.setFont('times', 'bold');
        
        // Detalle
        doc.text(String(item.descripcion || '').substring(0, 55).toUpperCase(), colPos[0] + 2, rowY + (rowH/2) + 1.5);
        // Bultos
        doc.text(String(item.bultos || '0'), colPos[1] + (colPos[2]-colPos[1])/2, rowY + (rowH/2) + 1.5, { align: 'center' });
        // Cantidad
        doc.text(String(item.cantidad || '0'), colPos[2] + (colPos[3]-colPos[2])/2, rowY + (rowH/2) + 1.5, { align: 'center' });
        // Precio Unitario
        doc.text(formatN(item.precioUnitario), colPos[4] - 1.5, rowY + (rowH/2) + 1.5, { align: 'right' });
        // Descuento
        doc.text(`${item.descuento || 0}%`, colPos[4] + (colPos[5]-colPos[4])/2, rowY + (rowH/2) + 1.5, { align: 'center' });
        // Total Linea
        doc.text(formatN(item.totalLinea), colPos[6] - 1.5, rowY + (rowH/2) + 1.5, { align: 'right' });
      }
    }
    
    // Línea final de la tabla (borde inferior)
    doc.setDrawColor(EMERALD_DARK);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, tableEndY, PAGE_WIDTH - MARGIN, tableEndY);

    drawFooter(doc, sale, items);
  });

  if (options.printOnly) {
    doc.autoPrint();
    const blob = doc.output('bloburl');
    window.open(blob, '_blank');
  } else {
    doc.save(`VENTA_${Date.now()}.pdf`);
  }
};