
export async function countByOrgaoMes(req, res, getMongoClient) {
  const servidor = req.query.servidor;
  const unidadeCadastro = req.query.unidadeCadastro;

  // Construir filtros
  const filters = {};
  if (servidor) filters.servidor = servidor;
  if (unidadeCadastro) filters.unidadeCadastro = unidadeCadastro;

  // Validar filtros
  const sanitizedFilters = sanitizeFilters(filters);

  // Cache inteligente
  const cacheKey = servidor ? `orgaoMes:servidor:${servidor}:v4` :
    unidadeCadastro ? `orgaoMes:uac:${unidadeCadastro}:v4` :
      'orgaoMes:v4';

  return withCache(cacheKey, 3600, res, async () => {
    try {
      // Usar cache inteligente com Mongoose
      if (getMongoClient) {
        return await withSmartCache(
          'orgaoMes',
          sanitizedFilters,
          async () => {
            const pipeline = buildOrgaoMesPipeline(sanitizedFilters, 20, 12);
            const result = await executeAggregation(getMongoClient, pipeline);
            // Formatar resultado para o formato esperado
            return result.map(item => ({
              orgao: item.orgao,
              month: item.month,
              count: item.count
            }));
          },
          null,
          [] // Fallback seguro
        );
      }

      // Fallback para Mongoose aggregation
      throw new Error('getMongoClient não disponível');
    } catch (error) {
      logger.error('Erro ao buscar dados por órgão e mês:', { error: error.message });
      throw error;
    }
  });
}

/**
 * GET /api/aggregate/by-district
 * Agregação por distrito
 * 
 
export async function byDistrict(req, res) {
  // Este endpoint está implementado no geographicController
  // Mas mantemos aqui para compatibilidade com a rota de aggregate
  const { aggregateByDistrict } = await import('./geographicController.js');
  return aggregateByDistrict(req, res);
}

/**
 * GET /api/aggregate/top-protocolos-demora
 * Busca os 10 protocolos com maior tempo de resolução
 * 
 * Calcula o tempo de resolução como:
 * - Se concluído: dataConclusaoIso - dataCriacaoIso
 * - Se não concluído: data atual - dataCriacaoIso
 * 
 
export async function topProtocolosDemora(req, res, getMongoClient) {
  const limit = parseInt(req.query.limit) || 10;

  const cacheKey = `topProtocolosDemora:${limit}:v1`;

  return withCache(cacheKey, 300, res, async () => {
    try {
      // Buscar todos os registros com protocolo e data de criação
      const records = await Record.find({
        protocolo: { $exists: true, $ne: null, $ne: '' },
        $or: [
          { dataCriacaoIso: { $exists: true, $ne: null, $ne: '' } },
          { dataDaCriacao: { $exists: true, $ne: null, $ne: '' } }
        ]
      })
        .select('protocolo dataCriacaoIso dataDaCriacao dataConclusaoIso dataDaConclusao statusDemanda status tema assunto orgaos responsavel')
        .lean();

      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      // Calcular tempo de resolução para cada protocolo
      const protocolosComDemora = records
        .map(record => {
          // Obter data de criação (prioridade: dataCriacaoIso > dataDaCriacao)
          let dataCriacao = null;
          if (record.dataCriacaoIso) {
            dataCriacao = new Date(record.dataCriacaoIso + 'T00:00:00');
          } else if (record.dataDaCriacao) {
            // Tentar normalizar dataDaCriacao
            const normalized = normalizeDate(record.dataDaCriacao);
            if (normalized) {
              dataCriacao = new Date(normalized + 'T00:00:00');
            }
          }

          if (!dataCriacao || isNaN(dataCriacao.getTime())) {
            return null;
          }

          // Obter data de conclusão (se existir)
          let dataConclusao = null;
          let concluido = false;

          if (record.dataConclusaoIso) {
            dataConclusao = new Date(record.dataConclusaoIso + 'T00:00:00');
            concluido = true;
          } else if (record.dataDaConclusao) {
            const normalized = normalizeDate(record.dataDaConclusao);
            if (normalized) {
              dataConclusao = new Date(normalized + 'T00:00:00');
              concluido = true;
            }
          }

          // Calcular tempo de resolução em dias
          const dataFim = concluido && dataConclusao ? dataConclusao : hoje;
          const diffMs = dataFim.getTime() - dataCriacao.getTime();
          const tempoDemoraDias = Math.floor(diffMs / (1000 * 60 * 60 * 24));

          // Ignorar se tempo negativo (erro de data)
          if (tempoDemoraDias < 0) {
            return null;
          }

          return {
            protocolo: record.protocolo || 'N/A',
            tempoDemoraDias: tempoDemoraDias,
            dataCriacao: record.dataCriacaoIso || record.dataDaCriacao || 'N/A',
            dataConclusao: record.dataConclusaoIso || record.dataDaConclusao || null,
            concluido: concluido,
            statusDemanda: record.statusDemanda || record.status || 'N/A',
            tema: record.tema || 'N/A',
            assunto: record.assunto || 'N/A',
            orgaos: record.orgaos || 'N/A',
            responsavel: record.responsavel || 'N/A'
          };
        })
        .filter(item => item !== null)
        .sort((a, b) => b.tempoDemoraDias - a.tempoDemoraDias)
        .slice(0, limit);

      return {
        total: protocolosComDemora.length,
        protocolos: protocolosComDemora
      };
    } catch (error) {
      logger.error('Erro ao buscar protocolos com maior tempo de resolução:', { error: error.message });
      throw error;
    }
  });
}

