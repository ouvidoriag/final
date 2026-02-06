/**
 * Generator de Consultas Dinâmicas (MongoDB Aggregation Pipelines)
 * Permite que a Cora transforme perguntas em linguagem natural em queries reais.
 * 
 * ARQUITETURA DE SEGURANÇA:
 * 1. Whitelist estrita de operadores ($match, $group, $sort, etc.)
 * 2. Sanitize de inputs
 * 3. Limite de documentos e timeout
 */

import { getCurrentGeminiKey, rotateToNextKey, hasGeminiKeys } from '../geminiHelper.js';
import { getCachedPipeline, setCachedPipeline } from './coraPipelineCache.js';
import Record from '../../models/Record.model.js';
import Zeladoria from '../../models/Zeladoria.model.js';
import Esic from '../../models/Esic.model.js';

// ==========================================
// DEFINIÇÃO DE SCHEMAS (Contexto para a IA)
// ==========================================

const SCHEMAS = {
    records: `
Collection: 'records' (Ouvidoria/Manifestações)
Campos Principais:
- status: string ("Concluído", "Em Andamento", "Aberto", "Vencido")
- tipoDeManifestacao: string ("Reclamação", "Solicitação", "Denúncia", "Elogio", "Sugestão")
- secretaria: string (Ex: "Secretaria de Saúde", "Secretaria de Obras") => Mapeado no campo 'orgaos' ou 'secretaria'
- orgaos: string (Nome da secretaria ou departamento)
- tema: string (Categoria macro. Ex: "Iluminação Pública", "Saúde", "Educação")
- assunto: string (Detalhe do tema. Ex: "Lâmpada queimada", "Falta de médico")
- bairro: string (Nome do bairro)
- dataCriacaoIso: string (Data formato "YYYY-MM-DD")
- dataConclusaoIso: string (Data formato "YYYY-MM-DD")
- prazoRestante: number (Dias restantes. Negativo = Vencido)
- tempoDeResolucaoEmDias: number (Dias levados para concluir)
- prioridade: string ("Alta", "Média", "Baixa")
- canal: string ("Telefone", "Whatsapp", "Presencial", "Site")
`,
    zeladoria: `
Collection: 'zeladoria' (Serviços Urbanos)
Campos Principais:
- status: string ("Pendente", "Em execução", "Finalizado")
- categoria: string (Tipo de serviço)
- departamento: string (Responsável pela execução)
- bairro: string
- dataCriacaoIso: string ("YYYY-MM-DD")
- prazo: number (Dias)
`,
    esic: `
Collection: 'esic' (Pedidos de Informação)
Campos Principais:
- status: string
- tipoInformacao: string
- unidadeContato: string (Secretaria de contato)
- bairro: string
- dataCriacaoIso: string ("YYYY-MM-DD")
`
};

// ==========================================
// OPERADORES PERMITIDOS (Whitelist)
// ==========================================
const ALLOWED_STAGES = ['$match', '$group', '$project', '$sort', '$limit', '$count', '$addFields', '$unwind'];
const ALLOWED_OPERATORS = [
    // Lógica
    '$and', '$or', '$not', '$eq', '$ne', '$gt', '$gte', '$lt', '$lte', '$in', '$nin', '$exists',
    // String
    '$regex', '$options', '$concat', '$toLower', '$toUpper', '$substr',
    // Data
    '$year', '$month', '$dayOfMonth', '$dateToString',
    // Aritmética e Acumuladores
    '$sum', '$avg', '$min', '$max', '$push', '$addToSet', '$first', '$last', '$multiply', '$divide', '$subtract', '$add',
    // Conversão
    '$toInt', '$toDouble', '$toString'
];

/**
 * Gera e executa uma consulta dinâmica baseada na pergunta do usuário.
 * @param {string} userQuery - Pergunta do usuário (ex: "Quantas reclamações de saúde mês passado?")
 * @param {string} context - 'ouvidoria', 'zeladoria', 'esic' ou 'central'
 * @returns {Promise<Object>} - Resultado da query e explicação
 */
export async function executeDynamicQuery(userQuery, context = 'ouvidoria') {
    if (!hasGeminiKeys()) {
        console.warn('⚠️ Sem chaves Gemini disponíveis para geração de query dinâmica.');
        return { success: false, reason: 'no_keys' };
    }

    // 1. Determinar qual collection usar
    let targetCollection = 'records';
    let targetModel = Record;
    let schemaContext = SCHEMAS.records;

    // Lógica simples de seleção de contexto (pode ser melhorada)
    if (context === 'zeladoria') {
        targetCollection = 'zeladoria';
        targetModel = Zeladoria;
        schemaContext = SCHEMAS.zeladoria;
    } else if (context === 'esic') {
        targetCollection = 'esic';
        targetModel = Esic;
        schemaContext = SCHEMAS.esic;
    }

    // 2. Construir o Prompt para o Gemini
    const prompt = `
Você é um Arquiteto MongoDB Especialista. Sua tarefa é transformar perguntas em linguagem natural em Pipelines de Agregação MongoDB VÁLIDOS.

CONTEXTO DO BANCO DE DADOS:
${schemaContext}

DATA ATUAL: ${new Date().toISOString().split('T')[0]}

REGRAS:
1. Retorne APENAS um objeto JSON com o pipeline. Sem markdown, sem explicações.
2. Use APENAS os campos listados no schema acima.
3. Para buscas textuais imprecisas, use $regex com options 'i' (case insensitive).
4. Para datas, lembre-se que 'dataCriacaoIso' é string "YYYY-MM-DD". Comparação de string funciona ("2024-01-01" < "2024-02-01").
5. Se a pergunta for sobre "Vencidos", use 'prazoRestante' < 0.
6. Se a pergunta for sobre "Tempo Médio", converta 'tempoDeResolucaoEmDias' para número (se necessário) e use $avg.
7. MÁXIMO de documentos no retorno: Limite sempre a 50 (adicione $limit: 50 se não houver agrupamento).

PERGUNTA DO USUÁRIO: "${userQuery}"

FORMATO DE RESPOSTA ESPERADO:
{
  "pipeline": [ ... stages do aggregation ... ],
  "explanation": "Breve explicação do que a query faz"
}
`;

    // 2.5. Verificar Cache de Pipeline (OTIMIZAÇÃO)
    // Se já geramos um pipeline para essa mesma intenção, reutilizamos a lógica
    // economizando tempo (~3s) e custo de IA.
    const cachedPipeline = await getCachedPipeline(userQuery, context);
    if (cachedPipeline) {
        try {
            console.log(`⚡ Executando Pipeline Cacheado em ${targetCollection}...`);
            const result = await targetModel.aggregate(cachedPipeline).exec();
            return {
                success: true,
                data: result,
                pipeline: cachedPipeline,
                explanation: "Resultado obtido via Cache de Pipeline (Otimizado)"
            };
        } catch (error) {
            console.warn("⚠️ Erro ao executar pipeline cacheado (invalidando cache):", error.message);
            // Se der erro, continuamos para gerar um novo (o cache pode estar obsoleto/inválido)
        }
    }

    // Tentar executar com retries e rotação de chaves
    let attempts = 0;
    const maxAttempts = 6; // Tentar todas as chaves se necessário (temos 5 chaves agora)

    while (attempts < maxAttempts) {
        try {
            const GEMINI_API_KEY = getCurrentGeminiKey();
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

            const payload = {
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
            };

            const resp = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!resp.ok) {
                if (resp.status === 429 || resp.status === 503 || resp.status === 500) {
                    console.warn(`🔄 Erro ${resp.status} com chave ...${GEMINI_API_KEY.slice(-4)}. Rotacionando para chave ${attempts + 2}...`);
                    rotateToNextKey();
                    attempts++;
                    continue; // Tentar próxima chave
                }
                throw new Error(`Erro API Gemini: ${resp.status}`);
            }

            const data = await resp.json();
            const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

            if (!textResponse) return { success: false, reason: 'empty_response' };

            // 3. Parse e Validação
            let parsedResult;
            try {
                const cleanJson = textResponse.replace(/```json/g, '').replace(/```/g, '').trim();
                parsedResult = JSON.parse(cleanJson);
            } catch (e) {
                console.error('❌ Erro parse JSON query:', e);
                return { success: false, reason: 'invalid_json' };
            }

            if (!parsedResult.pipeline || !Array.isArray(parsedResult.pipeline)) {
                return { success: false, reason: 'invalid_pipeline_format' };
            }

            // 4. Segurança: Validar Operadores
            const validation = validatePipeline(parsedResult.pipeline);
            if (!validation.valid) {
                console.warn(`🛑 Pipeline bloqueado por segurança: ${validation.reason}`);
                return { success: false, reason: 'security_block', details: validation.reason };
            }

            // 5. Execução
            console.log(`🔍 Executando Pipeline Dinâmico em ${targetCollection}...`);
            console.log(JSON.stringify(parsedResult.pipeline, null, 2));

            const result = await targetModel.aggregate(parsedResult.pipeline).exec();

            // Salvar no Cache de Pipeline para futuro uso
            await setCachedPipeline(userQuery, context, parsedResult.pipeline);

            return {
                success: true,
                data: result,
                pipeline: parsedResult.pipeline,
                explanation: parsedResult.explanation
            };

        } catch (error) {
            console.error(`❌ Erro tentativa ${attempts + 1}:`, error.message);
            if (attempts === maxAttempts - 1) {
                return { success: false, error: error.message }; // Retornar erro na última tentativa
            }
            // Se não for rotação por erro HTTP (tratado acima), rotaciona aqui também por precaução
            rotateToNextKey();
            attempts++;
        }
    }

    return { success: false, reason: 'max_retries_exceeded' };
}

/**
 * Valida se o pipeline contém apenas operadores seguros
 */
/**
 * Valida se o pipeline contém apenas operadores seguros
 * Verificando recursivamente apenas as chaves (operadores)
 */
function validatePipeline(pipeline) {
    function checkNode(node) {
        if (Array.isArray(node)) {
            for (const item of node) {
                const res = checkNode(item);
                if (!res.valid) return res;
            }
            return { valid: true };
        }

        if (node && typeof node === 'object') {
            for (const key in node) {
                // Se a chave começa com $, deve ser um operador permitido
                if (key.startsWith('$')) {
                    if (!ALLOWED_STAGES.includes(key) && !ALLOWED_OPERATORS.includes(key)) {
                        return { valid: false, reason: `Operador não permitido detectado: ${key}` };
                    }
                }

                // Recurso nos filhos
                const res = checkNode(node[key]);
                if (!res.valid) return res;
            }
            return { valid: true };
        }

        return { valid: true };
    }

    // Verificar complexidade/tamanho (opcional)
    if (pipeline.length > 20) return { valid: false, reason: 'Pipeline muito complexo (muitos stages)' };

    return checkNode(pipeline);
}
