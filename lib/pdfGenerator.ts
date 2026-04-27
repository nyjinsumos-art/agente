/* 
 * ATENTION DEVELOPER: Strictly modified Order PDF Generator.
 * - Set FIXED_ROWS to 25 per page.
 * - Adjusted table body line spacing to 0.3mm from vertical borders.
 * - Footer labels (TOTAL BLT & TOTAL) fully visible and aligned with columns.
 */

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

const formatN = (num: any) => {
  const n = Number(num) || 0;
  return n.toLocaleString('es-AR', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2,
    useGrouping: true 
  });
};

export const generateOrderPDF = (orderOrOrders: any | any[], options: { printOnly?: boolean, companyData?: any } = {}) => {
  const orders = Array.isArray(orderOrOrders) ? orderOrOrders : [orderOrOrders];
  if (orders.length === 0) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const { companyData } = options;

  const MARGIN = 5;
  const BOTTOM_MARGIN = 3; 
  const PAGE_WIDTH = 210;
  const PAGE_HEIGHT = 297;
  const CONTENT_WIDTH = PAGE_WIDTH - (MARGIN * 2);
  
  const APP_COLOR = '#059669'; 
  const DARK_APP_COLOR = '#065f46'; 

  const FIXED_ROWS = 25; 
  const FOOTER_HEIGHT = 12; 
  const GAP_TABLE_FOOTER = 0.3; 
  
  const FOOTER_Y = PAGE_HEIGHT - BOTTOM_MARGIN - FOOTER_HEIGHT; 
  const TABLE_END_Y = FOOTER_Y - GAP_TABLE_FOOTER; 

  // Definición de columnas compartida para alineación
  const colWidths = [130, 10, 10, 25, 25]; 
  const colPos = [MARGIN, MARGIN + 130, MARGIN + 140, MARGIN + 150, MARGIN + 175];

  const drawRoundedRect = (d: jsPDF, x: number, y: number, w: number, h: number, radius: number = 3, style: string = 'D') => {
    d.roundedRect(x, y, w, h, radius, radius, style);
  };

  const drawHeaderAndProvider = (d: jsPDF, order: any, startY: number) => {
    let y = startY;
    const headerHeight = 28; 
    d.setFillColor(APP_COLOR);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, headerHeight, 4, 'F');
    d.setTextColor(255, 255, 255);
    d.setFont('times', 'bold');
    d.setFontSize(14);
    
    const nombreEmpresa = companyData?.nombre || "GESTOR-MAS DISTRIBUCIÓN";
    const actividadEmpresa = companyData?.actividad || "SISTEMA DE GESTIÓN EMPRESARIAL";
    
    d.text(nombreEmpresa.toUpperCase(), MARGIN + 5, y + 9);
    d.setFontSize(11);
    d.text(actividadEmpresa.toUpperCase(), MARGIN + 5, y + 16.5);
    d.text("ORDEN DE COMPRA A PROVEEDOR", MARGIN + 5, y + 23);

    const nroPedido = String(order.id || order.numero || '0000').padStart(8, '0');
    const fechaFormatted = formatDateDDMMYYYY(order.fecha || order.created_at || new Date().toISOString());

    d.setFontSize(13);
    d.text(`FECHA: ${fechaFormatted}`, PAGE_WIDTH - MARGIN - 5, y + 9, { align: 'right' });
    d.text(`ORDEN: ${nroPedido}`, PAGE_WIDTH - MARGIN - 5, y + 16.5, { align: 'right' });
    d.text(`ESTADO: ${String(order.estado || 'PENDIENTE').toUpperCase()}`, PAGE_WIDTH - MARGIN - 5, y + 23, { align: 'right' });

    y += headerHeight + 0.3;

    const provHeight = 26; 
    d.setDrawColor(APP_COLOR);
    d.setLineWidth(0.4);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, provHeight, 4, 'D');
    
    const provNom = order.proveedor || order.proveedor_nombre || '-';
    d.setTextColor(30, 41, 59);
    d.setFontSize(14);
    d.setFont('times', 'bold');
    d.text(`PROVEEDOR: ${provNom.toUpperCase()}`, MARGIN + 5, y + 9);
    d.setFontSize(13);
    d.setFont('helvetica', 'normal');
    d.text(`DIR: ${order.proveedor_direccion || '-'}`, MARGIN + 5, y + 16);
    d.text(`TEL: ${order.proveedor_telefono || '-'}`, MARGIN + 5, y + 23);
    d.text(`LOC: ${order.proveedor_localidad || '-'}`, PAGE_WIDTH - MARGIN - 5, y + 23, { align: 'right' });

    y += provHeight + 0.3;

    const tableHeaderHeight = 9.5;
    d.setFillColor(APP_COLOR);
    d.roundedRect(MARGIN, y, CONTENT_WIDTH, tableHeaderHeight, 2, 2, 'F');
    d.setTextColor(255, 255, 255);
    d.setFontSize(10);
    d.setFont('times', 'bold');
    const headers = ["PRODUCTO", "BLTO", "CANT", "   PRECIO U.", "TOTAL"];
    headers.forEach((h, i) => d.text(h, colPos[i] + (colWidths[i] / 2), y + 6, { align: 'center' }));

    y += tableHeaderHeight + 0.3; 

    return { y };
  };

  const drawFooterArea = (d: jsPDF, order: any, totalBultos: number, totalItems: number) => {
    d.setFontSize(10);
    d.setFont('times', 'bold');
    const textY = FOOTER_Y + 7.5;
    
    // 1. TOTAL BULTOS: Etiqueta y Valor
    d.setFillColor(APP_COLOR);
    // Caja que abarca el espacio previo a la columna BLTO
    drawRoundedRect(d, colPos[1] - 25, FOOTER_Y, 35, FOOTER_HEIGHT, 2, 'F');
    d.setTextColor(255, 255, 255);
    
    const bValueText = String(totalBultos);
    const bLabelText = "TOTAL BLT:";
    // Valor centrado en su columna (colPos[1])
    d.text(bValueText, colPos[1] + (colWidths[1] / 2), textY, { align: 'center' });
    // Título a la izquierda del valor
    d.text(bLabelText, colPos[1] - 2, textY, { align: 'right' });

    // 2. MONTO TOTAL: Etiqueta y Valor
    d.setFillColor(APP_COLOR);
    // Caja alineada al final
    const tBoxX = colPos[3]; 
    const tBoxW = (PAGE_WIDTH - MARGIN) - tBoxX;
    drawRoundedRect(d, tBoxX, FOOTER_Y, tBoxW, FOOTER_HEIGHT, 2, 'F');
    
    const tValueText = `$ ${formatN(order.total || 0)}`;
    const tLabelText = "TOTAL:";
    // Valor alineado a la derecha al final del cuadro
    d.text(tValueText, PAGE_WIDTH - MARGIN - 3, textY, { align: 'right' });
    // Título a la izquierda del valor numérico
    const tValueWidth = d.getTextWidth(tValueText);
    d.text(tLabelText, PAGE_WIDTH - MARGIN - tValueWidth - 6, textY, { align: 'right' });

    // Conteo de ítems informativo
    d.setTextColor(30, 41, 59);
    d.setFontSize(9);
    d.text(`${totalItems} ÍTEMS EN LISTA`, MARGIN + 5, textY);
  };

  orders.forEach((order, orderIndex) => {
    if (orderIndex > 0) doc.addPage();

    let { y: currentY } = drawHeaderAndProvider(doc, order, MARGIN);
    const tableStartY = currentY;
    const availableTableHeight = TABLE_END_Y - tableStartY;
    const rowH = availableTableHeight / FIXED_ROWS; 
    
    let totalBultosCount = 0;
    let rawItems = order.items;
    if (typeof rawItems === 'string') { try { rawItems = JSON.parse(rawItems); } catch (e) { rawItems = []; } }
    const itemsList = Array.isArray(rawItems) ? [...rawItems] : [];
    const totalItemsCount = itemsList.length;
    
    let currentItemIdx = 0;

    while (currentItemIdx < itemsList.length || (orderIndex === 0 && currentItemIdx === 0)) {
      for (let i = 0; i < FIXED_ROWS; i++) {
        const rowY = tableStartY + (i * rowH);
        doc.setDrawColor(DARK_APP_COLOR);
        doc.setLineWidth(0.1);
        doc.line(MARGIN + 0.3, rowY + rowH, PAGE_WIDTH - MARGIN - 0.3, rowY + rowH);

        const item = itemsList[currentItemIdx];
        if (item) {
          doc.setFontSize(13); 
          doc.setFont('times', 'bold');
          doc.setTextColor(30, 41, 59);
          
          const desc = String(item.descripcion || '-').toUpperCase();
          const detailLines = doc.splitTextToSize(desc, colWidths[0] - 3);
          doc.text(detailLines[0], colPos[0] + 1.5, rowY + (rowH / 2) + 1.5);

          const bultos = Number(item.bultos || 0);
          totalBultosCount += bultos;
          const unitPrice = Number(item.costo_unitario || item.precioUnitario || 0);
          const qty = Number(item.cantidad || 0);
          const lineTotal = Number(item.total_costo || (qty * unitPrice));

          const centerOffset = rowY + (rowH / 2) + 1.5;
          doc.text(String(bultos), colPos[1] + (colWidths[1] / 2), centerOffset, { align: 'center' });
          doc.text(String(qty), colPos[2] + (colWidths[2] / 2), centerOffset, { align: 'center' });
          
          doc.text(formatN(unitPrice), colPos[3] + colWidths[3] - 1.5, centerOffset, { align: 'right' });
          doc.text(formatN(lineTotal), colPos[4] + colWidths[4] - 1.5, centerOffset, { align: 'right' });

          currentItemIdx++;
        }
      }

      doc.setDrawColor(APP_COLOR);
      doc.setLineWidth(0.4);
      doc.line(MARGIN, tableStartY, MARGIN, TABLE_END_Y);
      doc.line(PAGE_WIDTH - MARGIN, tableStartY, PAGE_WIDTH - MARGIN, TABLE_END_Y);
      colPos.slice(1).forEach(x => doc.line(x, tableStartY, x, TABLE_END_Y));
      doc.line(MARGIN, TABLE_END_Y, PAGE_WIDTH - MARGIN, TABLE_END_Y);

      if (currentItemIdx < itemsList.length) {
        doc.addPage();
        drawHeaderAndProvider(doc, order, MARGIN);
      } else {
        break;
      }
    }
    drawFooterArea(doc, order, totalBultosCount, totalItemsCount);
  });

  if (options.printOnly) {
    doc.autoPrint();
    const pdfBlobUrl = doc.output('bloburl');
    window.open(pdfBlobUrl, '_blank')?.focus();
  } else {
    doc.save(`PEDIDO_${Date.now()}.pdf`);
  }
};