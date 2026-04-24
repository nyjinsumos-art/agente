// ... (mismas funciones auxiliares anteriores)

export const generateSalesPDF = (saleOrSales: any | any[], options: { printOnly?: boolean, companyData?: any } = {}) => {
  // ... (mismo inicio de configuración)

  const drawHeader = (d: jsPDF, sale: any, startY: number) => {
    // ... (mismo bloque de dibujo de cabecera de empresa)

    const clientH = 22; 
    d.setDrawColor(EMERALD_DARK);
    d.setLineWidth(0.3);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, clientH, 4, 'D');
    d.setTextColor(TEXT_BLACK);
    d.setFont('helvetica', 'bold');
    d.setFontSize(11);
    
    // Priorizamos 'cliente_id', pero si no existe (como en la tabla clientes), usamos 'id'
    const cId = sale.cliente_id || sale.id || sale.id_cliente || '0';
    const clienteIdStr = String(cId).padStart(4, '0');
    d.text(`NRO CLIENTE: ${clienteIdStr}`, MARGIN + 5, y + 6.5);
    
    const clientTel = sale.cliente_tel || sale.telefono || sale.client_tel || 'S/D';
    d.text(`TEL: ${clientTel}`, PAGE_WIDTH - MARGIN - 5, y + 6.5, { align: 'right' });
    
    // ... (resto de la función drawHeader igual)
  };

  // ... (resto de la lógica de generación igual)
};