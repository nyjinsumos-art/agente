// ... (mismo inicio del componente)

  useEffect(() => {
    if (initialData) {
      // Intentar recuperar el teléfono del agente si falta
      let currentAgenteTel = initialData.agente_tel || '';
      if (!currentAgenteTel && initialData.agente_nombre && agents.length > 0) {
        const foundAgent = agents.find((a: any) => a.nombre === initialData.agente_nombre);
        if (foundAgent) currentAgenteTel = foundAgent.telefono;
      }

      setFormData({ 
        presupuesto_id: initialData.presupuesto_id ? Number(initialData.presupuesto_id) : null,
        fecha: initialData.fecha || today, 
        cliente: initialData.cliente || '', 
        nombre_comercial: initialData.nombre_comercial || '',
        direccion: initialData.direccion || '', 
        cuit: initialData.cuit || '',
        tipo: initialData.tipo || 'Presupuesto', 
        numero: initialData.numero || '', 
        condicion: initialData.condicion || 'Contado', 
        estado: initialData.estado || 'Pendiente', 
        descuento_global: Number(initialData.descuento_global || 0),
        // Aquí capturamos 'id' si 'cliente_id' no está presente en la respuesta de la API
        cliente_id: (initialData.cliente_id || initialData.id) ? Number(initialData.cliente_id || initialData.id) : null,
        agente_nombre: initialData.agente_nombre || '',
        agente_tel: currentAgenteTel,
        transportista_nombre: initialData.transportista_nombre || '',
        cliente_tel: initialData.cliente_tel || '',
        cliente_localidad: initialData.cliente_localidad || '',
        cliente_horario: initialData.cliente_horario || ''
      });
      // ... (resto del useEffect)
    }
    // ...
  }, [initialData, nextId, today, articles, agents]);

// ... (resto del componente igual)