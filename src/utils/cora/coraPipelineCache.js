/**
 * Sistema de Cache para Pipelines de Agregação da CORA (Otimização)
 * Armazena a *lógica* de busca (pipeline) para reutilização com dados frescos.
 * 
 * MELHORIA DE PERFORMANCE:
 * - Reduz tempo de resposta em ~3s (pula geração da IA)
 * - Reduz custos de API (menos tokens)
 * - Mantém consistência nas respostas analíticas
 */

import crypto from 'crypto';
import { setDbCache, getDbCache } from '../cache/dbCache.js';
import { normalizarTexto } from '../nlpHelper.js';

// Cache em memória para acesso ultra-rápido
const memoryPipelineCache = new Map();
const PIPELINE_TTL_DB = 7 * 24 * 60 * 60; // 7 dias (lógica muda pouco)
const PIPELINE_TTL_MEMORY = 30 * 60 * 1000; // 30 minutos

/**
 * Gerar hash único para a intenção da pergunta
 * Normaliza o texto para que "ranking saúde" e "ranking de saude" gerem o mesmo hash
 */
function hashPipelineIntent(texto, context) {
    // Normalização agressiva: remove stop words comuns de ligação para focar na intenção
    // Ex: "qual o ranking de saude" -> "ranking saude"
    let cleanText = normalizarTexto(texto)
        .replace(/\b(qual|quais|que|de|da|do|os|as|o|a|em|na|no|com|por|para)\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const hash = crypto.createHash('md5')
        .update(`${context}:${cleanText}`)
        .digest('hex')
        .substring(0, 16);

    return `cora:pipeline:${hash}`;
}

/**
 * Buscar pipeline cacheado
 */
export async function getCachedPipeline(texto, context) {
    const hash = hashPipelineIntent(texto, context);

    // 1. Memória
    if (memoryPipelineCache.has(hash)) {
        const entry = memoryPipelineCache.get(hash);
        if (entry.expiry > Date.now()) {
            console.log(`⚡ Pipeline Cache Hit (Memória): ${hash}`);
            return entry.pipeline;
        }
        memoryPipelineCache.delete(hash);
    }

    // 2. Banco de Dados (Redis/Mongo)
    try {
        const cached = await getDbCache(hash);
        if (cached && cached.pipeline) {
            console.log(`⚡ Pipeline Cache Hit (Banco): ${hash}`);

            // Re-hidratar memória
            memoryPipelineCache.set(hash, {
                pipeline: cached.pipeline,
                expiry: Date.now() + PIPELINE_TTL_MEMORY
            });

            return cached.pipeline;
        }
    } catch (e) {
        console.warn('Erro ao ler cache de pipeline:', e.message);
    }

    return null;
}

/**
 * Salvar pipeline no cache
 */
export async function setCachedPipeline(texto, context, pipeline) {
    const hash = hashPipelineIntent(texto, context);

    // Salvar memória
    memoryPipelineCache.set(hash, {
        pipeline,
        expiry: Date.now() + PIPELINE_TTL_MEMORY
    });

    // Salvar banco
    try {
        await setDbCache(hash, {
            pipeline,
            originalQuery: texto,
            createdAt: new Date().toISOString()
        }, PIPELINE_TTL_DB);
        console.log(`💾 Pipeline salvo no cache: ${hash}`);
    } catch (e) {
        console.warn('Erro ao salvar cache de pipeline:', e.message);
    }
}
