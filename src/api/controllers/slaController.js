/**
 * Controller de SLA
 * /api/sla/summary
 * 
 * REFATORAÇÃO: Prisma → Mongoose
 * Data: 03/12/2025
 * CÉREBRO X-3
 */

import { withCache } from '../../utils/formatting/responseHelper.js';
import { getDataCriacao, isConcluido, isIndeferido, getStatusCategory, getTempoResolucaoEmDias, addMesFilterMongo } from '../../utils/formatting/dateUtils.js';
import Record from '../../models/Record.model.js';
import { logger } from '../../utils/logger.js';

/**
 * GET /api/sla/summary
 * Resumo de SLA: concluídos, indeferidos, em aberto (por tempo)
 * Query params: servidor, unidadeCadastro, meses, status
 */
export async function slaSummary(req, res) {
  const servidor = req.query.servidor;
  const unidadeCadastro = req.query.unidadeCadastro;
  const meses = req.query.meses ? (Array.isArray(req.query.meses) ? req.query.meses : [req.query.meses]) : null;
  const statusFilter = req.query.status; // 'concluidas', 'indeferidas', 'em-aberto'

  const statusKey = statusFilter ? `:status:${statusFilter}` : '';
  const key = servidor ? `sla:servidor:${servidor}${statusKey}:v5` :
    unidadeCadastro ? `sla:uac:${unidadeCadastro}${statusKey}:v5` :
      meses ? `sla:meses:${meses.sort().join(',')}${statusKey}:v5` :
        `sla${statusKey}:v5`;

  // Cache de 5 horas (dados de SLA seguem o mesmo ritmo de atualização)
  // Timeout de 90s para evitar 504 em cálculos pesados (alinhado com dataLoader)
  return withCache(key, 18000, res, async () => {
    const filter = {};
    if (servidor) filter.servidor = servidor;
    if (unidadeCadastro) filter.unidadeCadastro = unidadeCadastro;

    // Adicionar filtro de meses se fornecido
    addMesFilterMongo(filter, meses);

    const today = new Date();

    // OTIMIZAÇÃO: Adicionar filtro de data (últimos 24 meses) para melhor performance
    const twoYearsAgo = new Date(today);
    twoYearsAgo.setMonth(today.getMonth() - 24);
    const minDateStr = twoYearsAgo.toISOString().slice(0, 10);

    // Adicionar filtro de data se não houver filtro de meses
    if (!meses || meses.length === 0) {
      if (!filter.$or) filter.$or = [];
      filter.$or.push(
        { dataCriacaoIso: { $gte: minDateStr } },
        { dataDaCriacao: { $regex: today.getFullYear().toString() } },
        { dataDaCriacao: { $regex: (today.getFullYear() - 1).toString() } }
      );
    }

    // OTIMIZAÇÃO: Adicionar filtro de dataCriacaoIso para reduzir volume
    // Buscar apenas registros dos últimos 24 meses (já filtrado acima)
    if (!filter.$or) filter.$or = [];
    filter.$or.push(
      { dataCriacaoIso: { $gte: minDateStr } },
      { dataDaCriacao: { $ne: null } }
    );

    // Buscar campos necessários usando sistema global de datas
    // OTIMIZADO: Reduzir take e usar filtros mais específicos
    const rows = await Record.find(filter)
      .select('dataCriacaoIso dataDaCriacao dataConclusaoIso dataDaConclusao tempoDeResolucaoEmDias status statusDemanda tipoDeManifestacao')
      .limit(20000)
      .lean();

    // Buckets: concluídos, indeferidos, em aberto (por tempo de resolução)
    const buckets = {
      concluidos: 0,      // Concluídas
      indeferidos: 0,     // Indeferidas
      verdeClaro: 0,      // Em aberto: 0-30 dias
      amarelo: 0,         // Em aberto: 31-60 dias
      vermelho: 0         // Em aberto: 61+ dias (atraso)
    };

    for (const r of rows) {
      const categoria = getStatusCategory(r);

      // FILTRO DE STATUS: Se um filtro foi aplicado, processar apenas registros da categoria
      if (statusFilter) {
        if (statusFilter === 'concluidas' && categoria !== 'concluida') continue;
        if (statusFilter === 'indeferidas' && categoria !== 'indeferida') continue;
        if (statusFilter === 'em-aberto' && categoria !== 'em-aberto') continue;
      }

      // Se está concluído, marcar como concluído
      if (categoria === 'concluida') {
        buckets.concluidos += 1;
        continue;
      }

      // Se está indeferido, marcar como indeferido
      if (categoria === 'indeferida') {
        buckets.indeferidos += 1;
        continue;
      }

      // Se está em aberto, calcular tempo de resolução usando sistema global
      const tempoResolucao = getTempoResolucaoEmDias(r, true);

      // Se não conseguir calcular pelo tempo, calcular dias desde criação
      let days = tempoResolucao;
      if (days === null) {
        const dataCriacao = getDataCriacao(r);
        if (dataCriacao) {
          const d = new Date(dataCriacao + 'T00:00:00');
          if (!isNaN(d.getTime())) {
            days = Math.floor((today - d) / (1000 * 60 * 60 * 24));
          }
        }
      }

      if (days === null) continue;

      // Classificar por faixa de dias
      if (days <= 30) {
        buckets.verdeClaro += 1;
      } else if (days <= 60) {
        buckets.amarelo += 1;
      } else {
        buckets.vermelho += 1;
      }
    }

    return buckets;
  }, null, 90000); // Timeout de 90s (alinhado com dataLoader)
}

