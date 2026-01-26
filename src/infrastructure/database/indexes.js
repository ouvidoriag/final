/**
 * Índices MongoDB Otimizados
 * 
 * Baseados em uso real das queries
 * Performance para queries críticas
 */

import Record from '../../models/Record.model.js';
import ChatMessage from '../../models/ChatMessage.model.js';
import Zeladoria from '../../models/Zeladoria.model.js';
import Esic from '../../models/Esic.model.js';
import NotificacaoEmail from '../../models/NotificacaoEmail.model.js';

/**
 * Criar índices otimizados baseados em queries reais
 */
export async function createOptimizedIndexes() {
  console.log('🔧 Creating optimized MongoDB indexes...');

  try {
    // Índices para Records (principal)
    await Record.collection.createIndex(
      { protocolo: 1 }, 
      { unique: true, name: 'protocolo_unique' }
    );

    await Record.collection.createIndex(
      { dataCriacaoIso: -1, status: 1 },
      { name: 'data_status_desc' }
    );

    await Record.collection.createIndex(
      { secretaria: 1, status: 1, dataCriacaoIso: -1 },
      { name: 'secretaria_status_data' }
    );

    await Record.collection.createIndex(
      { bairro: 1, distrito: 1 },
      { name: 'bairro_distrito' }
    );

    await Record.collection.createIndex(
      { tema: 1, categoria: 1 },
      { name: 'tema_categoria' }
    );

    await Record.collection.createIndex(
      { responsavel: 1, dataCriacaoIso: -1 },
      { name: 'responsavel_data' }
    );

    await Record.collection.createIndex(
      { tipoDeManifestacao: 1, prioridade: 1 },
      { name: 'tipo_prioridade' }
    );

    // Índice composto para dashboard (query mais comum)
    await Record.collection.createIndex(
      { 
        dataCriacaoIso: -1, 
        secretaria: 1, 
        status: 1, 
        bairro: 1 
      },
      { name: 'dashboard_compound' }
    );

    // Índices para ChatMessage
    await ChatMessage.collection.createIndex(
      { sessionId: 1, timestamp: 1 },
      { name: 'session_timestamp' }
    );

    await ChatMessage.collection.createIndex(
      { timestamp: -1 },
      { name: 'timestamp_desc' }
    );

    await ChatMessage.collection.createIndex(
      { userId: 1, timestamp: -1 },
      { name: 'user_timestamp' }
    );

    // Índice TTL para mensagens antigas (30 dias)
    await ChatMessage.collection.createIndex(
      { timestamp: 1 },
      { expireAfterSeconds: 30 * 24 * 60 * 60, name: 'chat_ttl' }
    );

    // Índices para Zeladoria
    await Zeladoria.collection.createIndex(
      { numeroChamado: 1 },
      { unique: true, name: 'chamado_unique' }
    );

    await Zeladoria.collection.createIndex(
      { tipoServico: 1, situacao: 1 },
      { name: 'tipo_situacao' }
    );

    await Zeladoria.collection.createIndex(
      { logradouro: 1, bairro: 1 },
      { name: 'endereco' }
    );

    await Zeladoria.collection.createIndex(
      { dataSolicitacao: -1, situacao: 1 },
      { name: 'data_situacao' }
    );

    // Índices para ESIC
    await Esic.collection.createIndex(
      { numeroProtocolo: 1 },
      { unique: true, name: 'esic_protocolo_unique' }
    );

    await Esic.collection.createIndex(
      { dataPedido: -1, prazoResposta: 1 },
      { name: 'esic_prazo' }
    );

    await Esic.collection.createIndex(
      { status: 1, dataPedido: -1 },
      { name: 'esic_status_data' }
    );

    // Índices para NotificacaoEmail
    await NotificacaoEmail.collection.createIndex(
      { destinatario: 1, status: 1 },
      { name: 'email_status' }
    );

    await NotificacaoEmail.collection.createIndex(
      { dataEnvio: -1 },
      { name: 'envio_desc' }
    );

    await NotificacaoEmail.collection.createIndex(
      { status: 1, criadoEm: -1 },
      { name: 'status_criado' }
    );

    console.log('✅ All optimized indexes created successfully');
    return true;
  } catch (error) {
    console.error('❌ Error creating indexes:', error);
    return false;
  }
}

/**
 * Analisar performance dos índices
 */
export async function analyzeIndexPerformance() {
  console.log('📊 Analyzing index performance...');

  try {
    const collections = [
      { model: Record, name: 'records' },
      { model: ChatMessage, name: 'chatmessages' },
      { model: Zeladoria, name: 'zeladorias' },
      { model: Esic, name: 'esics' },
      { model: NotificacaoEmail, name: 'notificacaoemails' }
    ];

    for (const { model, name } of collections) {
      const indexes = await model.collection.getIndexes();
      console.log(`\n📋 Indexes for ${name}:`);
      
      for (const [indexName, indexSpec] of Object.entries(indexes)) {
        console.log(`  - ${indexName}: ${JSON.stringify(indexSpec.key)}`);
      }
    }

    return true;
  } catch (error) {
    console.error('❌ Error analyzing indexes:', error);
    return false;
  }
}

/**
 * Remover índices desnecessários
 */
export async function removeUnusedIndexes() {
  console.log('🗑️ Removing unused indexes...');

  try {
    // Índices que podem ser removidos (baseado em análise de uso)
    const unusedIndexes = [
      // Exemplo: remover se não for mais usado
      // { model: Record, name: 'old_index_name' }
    ];

    for (const { model, name } of unusedIndexes) {
      try {
        await model.collection.dropIndex(name);
        console.log(`✅ Dropped index: ${name}`);
      } catch (error) {
        console.log(`⚠️ Index ${name} not found or already dropped`);
      }
    }

    return true;
  } catch (error) {
    console.error('❌ Error removing indexes:', error);
    return false;
  }
}

/**
 * Verificar se índices estão sendo usados
 */
export async function checkIndexUsage() {
  console.log('🔍 Checking index usage...');

  try {
    // Esta função requer MongoDB profiler ou explain plans
    // Por ora, vamos verificar se os índices existem
    const stats = {};

    stats.records = await Record.collection.indexStats();
    stats.chatmessages = await ChatMessage.collection.indexStats();
    stats.zeladorias = await Zeladoria.collection.indexStats();
    stats.esics = await Esic.collection.indexStats();
    stats.notificacaoemails = await NotificacaoEmail.collection.indexStats();

    console.log('📊 Index usage stats:');
    for (const [collection, indexStats] of Object.entries(stats)) {
      console.log(`\n${collection}:`);
      for (const stat of indexStats) {
        console.log(`  - ${stat.name}: ${stat.accesses.ops} operations`);
      }
    }

    return stats;
  } catch (error) {
    console.error('❌ Error checking index usage:', error);
    return null;
  }
}

/**
 * Otimizar queries específicas
 */
export const queryOptimizations = {
  // Dashboard principal - query mais comum
  dashboardQuery: {
    pipeline: [
      {
        $match: {
          dataCriacaoIso: { $gte: new Date('2024-01-01') }
        }
      },
      {
        $group: {
          _id: '$secretaria',
          count: { $sum: 1 },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'Pendente'] }, 1, 0] }
          }
        }
      },
      { $sort: { count: -1 } }
    ],
    hint: 'dashboard_compound' // Forçar uso do índice composto
  },

  // Busca por protocolo
  protocoloQuery: {
    filter: { protocolo: '12345' },
    hint: 'protocolo_unique'
  },

  // Chat por sessão
  chatSessionQuery: {
    filter: { sessionId: 'uuid-here' },
    sort: { timestamp: 1 },
    hint: 'session_timestamp'
  }
};

/**
 * Setup completo de índices
 */
export async function setupIndexes() {
  console.log('🚀 Setting up database indexes...');
  
  const results = {
    created: await createOptimizedIndexes(),
    analyzed: await analyzeIndexPerformance(),
    usage: await checkIndexUsage()
  };

  if (results.created) {
    console.log('✅ Database indexes setup completed');
  } else {
    console.log('❌ Database indexes setup failed');
  }

  return results;
}
