
export function getDataCriacao(record) {
  // Prioridade 1: dataCriacaoIso (se disponível e válida)
  if (record.dataCriacaoIso) {
    const normalized = normalizeDate(record.dataCriacaoIso);
    if (normalized) return normalized;
  }
  
  // Prioridade 2: dataDaCriacao (100% dos registros têm este campo)
  if (record.dataDaCriacao) {
    const normalized = normalizeDate(record.dataDaCriacao);
    if (normalized) return normalized;
  }
  
  // Prioridade 3: data.data_da_criacao (do JSON)
  if (record.data && typeof record.data === 'object' && record.data.data_da_criacao) {
    const normalized = normalizeDate(record.data.data_da_criacao);
    if (normalized) return normalized;
  }
  
  return null;
}

export function getDataConclusao(record) {
  // Prioridade 1: dataConclusaoIso (se disponível e válida)
  if (record.dataConclusaoIso) {
    const normalized = normalizeDate(record.dataConclusaoIso);
    if (normalized) return normalized;
  }
  
  // Prioridade 2: dataDaConclusao
  if (record.dataDaConclusao) {
    const normalized = normalizeDate(record.dataDaConclusao);
    if (normalized) return normalized;
  }
  
  // Prioridade 3: data.data_da_conclusao (do JSON)
  if (record.data && typeof record.data === 'object' && record.data.data_da_conclusao) {
    const normalized = normalizeDate(record.data.data_da_conclusao);
    if (normalized) return normalized;
  }
  
  return null;
}

export function getMes(record) {
  const dataCriacao = getDataCriacao(record);
  if (dataCriacao) {
    return dataCriacao.slice(0, 7); // YYYY-MM
  }
  return null;
}

export function isConcluido(record) {
  // Verificar se tem data de conclusão
  if (getDataConclusao(record)) return true;
  
  // Verificar status
  const status = (record.status || record.statusDemanda || '').toLowerCase();
  return status.includes('concluída') || 
         status.includes('concluida') || 
         status.includes('encerrada') || 
         status.includes('finalizada') ||
         status.includes('resolvida') ||
         status.includes('arquivamento');
}

export function getTempoResolucaoEmDias(record, incluirZero = true) {
  // Prioridade 1: tempoDeResolucaoEmDias (campo direto)
  if (record.tempoDeResolucaoEmDias !== null && record.tempoDeResolucaoEmDias !== undefined && record.tempoDeResolucaoEmDias !== '') {
    const parsed = parseFloat(record.tempoDeResolucaoEmDias);
    if (!isNaN(parsed) && parsed >= 0 && parsed <= 1000) {
      let finalValue = parsed;
      if (parsed === 0) {
        const dataCriacao = getDataCriacao(record);
        const dataConclusao = getDataConclusao(record);
        if (dataCriacao && dataConclusao && dataCriacao === dataConclusao) {
          finalValue = 1; // Mesmo dia = 1 dia
        }
      }
      
      if (!incluirZero && finalValue === 0) {
        // Continuar tentando calcular das datas
      } else {
        return finalValue;
      }
    }
  }
  
  // Prioridade 2: Calcular a partir das datas ISO
  const dataCriacao = getDataCriacao(record);
  const dataConclusao = getDataConclusao(record);
  
  if (dataCriacao && dataConclusao) {
    const start = new Date(dataCriacao + 'T00:00:00');
    const end = new Date(dataConclusao + 'T00:00:00');
    if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
      let calculated = Math.floor((end - start) / (1000 * 60 * 60 * 24));
      if (calculated === 0) {
        calculated = 1;
      } else {
        calculated = calculated + 1;
      }
      if (calculated >= 0 && calculated <= 1000) {
        if (incluirZero || calculated > 0) {
          return calculated;
        }
      }
    }
  }
  
  // Prioridade 3: Calcular a partir de data.data_da_criacao e data.data_da_conclusao
  if (record.data && typeof record.data === 'object') {
    const dataCriacaoJson = normalizeDate(record.data.data_da_criacao);
    const dataConclusaoJson = normalizeDate(record.data.data_da_conclusao);
    
    if (dataCriacaoJson && dataConclusaoJson) {
      const start = new Date(dataCriacaoJson + 'T00:00:00');
      const end = new Date(dataConclusaoJson + 'T00:00:00');
      if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
        let calculated = Math.floor((end - start) / (1000 * 60 * 60 * 24));
        if (calculated === 0) {
          calculated = 1;
        } else {
          calculated = calculated + 1;
        }
        if (calculated >= 0 && calculated <= 1000) {
          if (incluirZero || calculated > 0) {
            return calculated;
          }
        }
      }
    }
  }
  
  return null;
}

/**
 * Filtra registros por mês(es) usando dataDaCriacao
 * @param {Object} where - Objeto where do Prisma
 * @param {string[]|null} meses - Array de meses no formato YYYY-MM
 * @returns {Object} - Objeto where atualizado
 */
/**
 * Filtra registros por mês(es) usando dataDaCriacao
 * @param {Object} where - Objeto where do Prisma (DEPRECATED - usar addMesFilterMongo)
 * @param {string[]|null} meses - Array de meses no formato YYYY-MM
 * @returns {Object} - Objeto where atualizado
 * @deprecated Use addMesFilterMongo para MongoDB
 */
export function addMesFilter(where, meses) {
  if (meses && meses.length > 0) {
    const monthFilters = meses.map(month => {
      // Se já está em formato YYYY-MM, usar diretamente
      if (/^\d{4}-\d{2}$/.test(month)) return month;
      // Se está em formato MM/YYYY, converter
      const match = month.match(/^(\d{2})\/(\d{4})$/);
      if (match) return `${match[2]}-${match[1]}`;
      return month;
    });
    
    // Adicionar filtro OR para qualquer um dos meses
    if (where.OR) {
      where.AND = [
        ...(where.AND || []),
        { OR: monthFilters.map(month => ({ dataDaCriacao: { startsWith: month } })) }
      ];
    } else {
      where.OR = monthFilters.map(month => ({
        dataDaCriacao: { startsWith: month }
      }));
    }
  }
  return where;
}

/**
 * Adiciona filtro de mês(es) para MongoDB
 * @param {Object} filter - Objeto filter do MongoDB
 * @param {string[]|null} meses - Array de meses no formato YYYY-MM ou MM/YYYY
 * @returns {Object} - Objeto filter atualizado com $or para meses
 */
export function addMesFilterMongo(filter, meses) {
  if (meses && meses.length > 0) {
    const monthFilters = meses.map(month => {
      // Se já está em formato YYYY-MM, usar diretamente
      if (/^\d{4}-\d{2}$/.test(month)) return month;
      // Se está em formato MM/YYYY, converter
      const match = month.match(/^(\d{2})\/(\d{4})$/);
      if (match) return `${match[2]}-${match[1]}`;
      return month;
    });
    
    // Criar filtro OR para qualquer um dos meses usando regex
    const monthOrFilters = monthFilters.map(month => ({
      dataDaCriacao: { $regex: `^${month}`, $options: 'i' }
    }));
    
    // Se já existe $or, combinar com AND
    if (filter.$or) {
      filter.$and = [
        ...(filter.$and || []),
        { $or: monthOrFilters }
      ];
    } else {
      filter.$or = monthOrFilters;
    }
  }
  return filter;
}

