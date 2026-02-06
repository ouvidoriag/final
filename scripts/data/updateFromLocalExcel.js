/**
 * Script de Atualização de Dados a partir de Excel Local
 * 
 * Atualiza o banco de dados com dados de uma planilha Excel local (.xlsx)
 * Baseado no scripts/data/updateFromGoogleSheets.js
 * Otimizado com bulkWrite para alta performance
 * 
 * Uso: node scripts/data/updateFromLocalExcel.js <caminho-do-arquivo>
 */

import 'dotenv/config';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import XLSX from 'xlsx';
import mongoose from 'mongoose';
import { initializeDatabase } from '../../src/config/database.js';
import Record from '../../src/models/Record.model.js';
import { normalizeDate } from '../../src/utils/formatting/dateUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Caminho padrão (pode ser sobrescrito por argumento)
const DEFAULT_FILE_PATH = 'c:\\Users\\Well\\Desktop\\FUNCIONANDO\\ogfinal\\Dashboard_Duque_de_Caxias_Ouvidoria_Duque_de_Caxias_Tabela_ATUALIZADA (2).xlsx';

/**
 * Normaliza um campo string
 */
function cleanString(str) {
    if (!str || str === '-' || str === '' || str === 'null' || str === 'undefined') return null;
    const cleaned = String(str).trim();
    return cleaned || null;
}

/**
 * Normaliza protocolo para comparação (remove espaços, normaliza)
 */
function normalizeProtocolo(protocolo) {
    if (!protocolo) return null;
    // Converter para string, remover espaços extras, trim
    return String(protocolo).trim().replace(/\s+/g, '') || null;
}

/**
 * Normalizar string para lowercase sem acentos
 */
function normalizeToLowercase(str) {
    if (!str || typeof str !== 'string') {
        return null;
    }
    return str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove diacríticos
        .toLowerCase()
        .trim();
}

/**
 * Extrai e limpa o nome do bairro
 */
function cleanBairro(rawBairro, rawEndereco) {
    let bairro = cleanString(rawBairro);
    const endereco = cleanString(rawEndereco);

    // 1. Se bairro já existe, limpar ruídos comuns
    if (bairro) {
        if (bairro.includes(',') && bairro.includes('-')) {
            const parts = bairro.split('-');
            const candidate = parts[parts.length - 1].trim();
            if (candidate.length > 2 && isNaN(candidate.replace(/\D/g, ''))) {
                return candidate;
            }
        }
        return bairro;
    }

    // 2. Se bairro vazio, tentar extrair do endereço
    if (endereco && endereco.includes('-')) {
        const parts = endereco.split('-');
        const candidate = parts[parts.length - 1].trim();
        if (candidate.length > 2 && isNaN(candidate.replace(/\D/g, ''))) {
            return candidate;
        }
    }

    return "Não informado";
}

/**
 * Normaliza dados de um registro
 */
function normalizeRecordData(row) {
    // Mapeamento flexível de colunas (Excel pode ter nomes variados)
    const getCol = (possibleNames) => {
        for (const name of possibleNames) {
            if (row[name] !== undefined) return row[name];
        }
        return undefined;
    };

    const protocolo = cleanString(getCol(['protocolo', 'Protocolo', 'PROTOCOLO']));

    const normalized = {
        data: row, // JSON completo
        protocolo: protocolo,
        dataDaCriacao: cleanString(getCol(['data_da_criacao', 'dataDaCriacao', 'Data da Criação', 'Data da criação'])),
        statusDemanda: cleanString(getCol(['status_demanda', 'statusDemanda', 'Status Demanda', 'Status da Demanda'])),
        prazoRestante: cleanString(getCol(['prazo_restante', 'prazoRestante', 'Prazo Restante'])),
        dataDaConclusao: cleanString(getCol(['data_da_conclusao', 'dataDaConclusao', 'Data da Conclusão', 'Data da conclusão'])),
        tempoDeResolucaoEmDias: cleanString(getCol(['tempo_de_resolucao_em_dias', 'tempoDeResolucaoEmDias', 'Tempo de Resolução em Dias'])),
        prioridade: cleanString(getCol(['prioridade', 'Prioridade'])),
        tipoDeManifestacao: cleanString(getCol(['tipo_de_manifestacao', 'tipoDeManifestacao', 'Tipo de Manifestação', 'Tipo'])),
        tema: cleanString(getCol(['tema', 'Tema'])),
        assunto: cleanString(getCol(['assunto', 'Assunto'])),
        canal: cleanString(getCol(['canal', 'Canal'])),
        endereco: cleanString(getCol(['endereco', 'Endereco', 'Endereço'])),
        unidadeCadastro: cleanString(getCol(['unidade_cadastro', 'unidadeCadastro', 'Unidade Cadastro', 'Setor', 'setor'])),
        unidadeSaude: cleanString(getCol(['unidade_saude', 'unidadeSaude', 'Unidade Saúde', 'Unidade Saude'])),
        status: cleanString(getCol(['status', 'Status'])),
        servidor: cleanString(getCol(['servidor', 'Servidor'])),
        responsavel: cleanString(getCol(['responsavel', 'Responsavel', 'Responsável'])),
        verificado: cleanString(getCol(['verificado', 'Verificado'])),
        orgaos: cleanString(getCol(['orgaos', 'Orgaos', 'Órgãos', 'Secretaria', 'secretaria'])),
        bairro: cleanBairro(getCol(['bairro', 'Bairro']), getCol(['endereco', 'Endereco', 'Endereço'])),
    };

    normalized.temaLowercase = normalizeToLowercase(normalized.tema);
    normalized.assuntoLowercase = normalizeToLowercase(normalized.assunto);
    normalized.canalLowercase = normalizeToLowercase(normalized.canal);
    normalized.orgaosLowercase = normalizeToLowercase(normalized.orgaos);
    normalized.statusDemandaLowercase = normalizeToLowercase(normalized.statusDemanda);
    normalized.tipoDeManifestacaoLowercase = normalizeToLowercase(normalized.tipoDeManifestacao);
    normalized.responsavelLowercase = normalizeToLowercase(normalized.responsavel);

    normalized.dataCriacaoIso = normalizeDate(normalized.dataDaCriacao);
    normalized.dataConclusaoIso = normalizeDate(normalized.dataDaConclusao);

    // CÁLCULO AUTOMÁTICO DE TEMPO (Se não vier na planilha)
    if (!normalized.tempoDeResolucaoEmDias && normalized.dataCriacaoIso && normalized.dataConclusaoIso) {
        try {
            const start = new Date(normalized.dataCriacaoIso + 'T12:00:00');
            const end = new Date(normalized.dataConclusaoIso + 'T12:00:00');

            if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
                let diffTime = end.getTime() - start.getTime();
                let diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                if (diffDays < 0) diffDays = 0;
                if (diffDays === 0 && normalized.dataCriacaoIso === normalized.dataConclusaoIso) diffDays = 1;

                normalized.tempoDeResolucaoEmDias = String(diffDays);
            }
        } catch (e) {
            // Ignorar erro
        }
    }

    return normalized;
}

/**
 * Função principal
 */
async function main() {
    const args = process.argv.slice(2);
    const filePath = args[0] || DEFAULT_FILE_PATH;

    console.log('🚀 Iniciando atualização de dados a partir de Excel Local (Otimizado)...');
    console.log(`📁 Arquivo: ${filePath}\n`);

    if (!fs.existsSync(filePath)) {
        console.error(`❌ Arquivo não encontrado: ${filePath}`);
        process.exit(1);
    }

    try {
        const mongoUrl = process.env.MONGODB_ATLAS_URL || process.env.DATABASE_URL;
        if (!mongoUrl) throw new Error('❌ Mongo URL não definida no .env');

        await initializeDatabase(mongoUrl);
        console.log('✅ Conectado ao banco de dados\n');

        // Ler Excel
        console.log('📥 Lendo arquivo Excel...');
        const workbook = XLSX.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: null });

        console.log(`✅ ${json.length} linhas encontradas na aba "${sheetName}"\n`);

        if (json.length === 0) {
            console.log('⚠️ Nenhum dado encontrado na planilha');
            return;
        }

        const countBefore = await Record.countDocuments();
        console.log(`📊 Registros no banco antes: ${countBefore}\n`);

        console.log('🔍 Buscando registros existentes no banco...');
        const existingRecords = await Record.find({
            protocolo: { $ne: null, $exists: true }
        }).lean();

        const existingDataMap = new Map();
        existingRecords.forEach(record => {
            const protocoloNormalizado = normalizeProtocolo(record.protocolo);
            if (protocoloNormalizado) {
                existingDataMap.set(protocoloNormalizado, record);
            }
        });

        console.log(`✅ ${existingDataMap.size} registros mapeados do banco\n`);

        // Helper para comparar valores
        function valuesEqual(val1, val2) {
            const v1 = val1 === null || val1 === undefined ? null : String(val1).trim();
            const v2 = val2 === null || val2 === undefined ? null : String(val2).trim();
            return v1 === v2;
        }

        // Helper para detectar mudanças
        function getChangedFields(newData, existingRecord) {
            const changedFields = {};
            let hasChanges = false;
            const fieldsToCompare = [
                'protocolo', 'dataDaCriacao', 'statusDemanda', 'prazoRestante',
                'dataDaConclusao', 'tempoDeResolucaoEmDias', 'prioridade',
                'tipoDeManifestacao', 'tema', 'assunto', 'canal', 'endereco',
                'unidadeCadastro', 'unidadeSaude', 'status', 'servidor',
                'responsavel', 'verificado', 'orgaos', 'dataCriacaoIso',
                'dataConclusaoIso', 'bairro'
            ];

            for (const field of fieldsToCompare) {
                if (!valuesEqual(newData[field], existingRecord[field])) {
                    changedFields[field] = newData[field];
                    hasChanges = true;
                }
            }

            // Comparar JSON data se houver mudanças profundas
            if (hasChanges) {
                changedFields.data = newData.data;
            }

            return { changedFields, hasChanges };
        }

        const toInsert = [];
        const toUpdate = [];
        let skipped = 0;
        let unchanged = 0;
        const protocolosProcessados = new Set();

        console.log('🔄 Processando dados...');

        for (const row of json) {
            const normalized = normalizeRecordData(row);
            const proto = normalizeProtocolo(normalized.protocolo);

            if (!proto) {
                skipped++;
                continue;
            }

            if (protocolosProcessados.has(proto)) continue;
            protocolosProcessados.add(proto);

            const existingRecord = existingDataMap.get(proto);

            if (existingRecord) {
                const { changedFields, hasChanges } = getChangedFields(normalized, existingRecord);
                if (hasChanges) {
                    toUpdate.push({ _id: existingRecord._id, protocol: proto, changedFields });
                } else {
                    unchanged++;
                }
            } else {
                toInsert.push(normalized);
            }
        }

        console.log(`📊 Resumo do processamento:`);
        console.log(`   - Atualizar: ${toUpdate.length}`);
        console.log(`   - Inserir: ${toInsert.length}`);
        console.log(`   - Inalterados: ${unchanged}`);
        console.log(`   - Ignorados (sem protocolo): ${skipped}\n`);

        // Insert (BulkWrite)
        if (toInsert.length > 0) {
            console.log(`➕ Inserindo ${toInsert.length} novos registros...`);
            const batchSize = 1000;
            for (let i = 0; i < toInsert.length; i += batchSize) {
                console.log(`   Lote ${Math.ceil((i + 1) / batchSize)}/${Math.ceil(toInsert.length / batchSize)} de inserts...`);
                const slice = toInsert.slice(i, i + batchSize);

                const ops = slice.map(doc => ({
                    insertOne: { document: doc }
                }));

                try {
                    await Record.bulkWrite(ops, { ordered: false });
                } catch (e) {
                    console.error(`   ⚠️ Erro parcial no lote de insert: ${e.message}`);
                }
            }
        }

        // Update (BulkWrite)
        if (toUpdate.length > 0) {
            console.log(`🔄 Atualizando ${toUpdate.length} registros (Bulk Write)...`);

            const batchSize = 1000;
            let processed = 0;

            for (let i = 0; i < toUpdate.length; i += batchSize) {
                const slice = toUpdate.slice(i, i + batchSize);

                const ops = slice.map(item => ({
                    updateOne: {
                        filter: { _id: item._id },
                        update: { $set: item.changedFields }
                    }
                }));

                try {
                    const result = await Record.bulkWrite(ops, { ordered: false });
                    processed += slice.length;
                    console.log(`   ✅ Lote ${Math.ceil((i + 1) / batchSize)}/${Math.ceil(toUpdate.length / batchSize)}: ${result.modifiedCount} modificados`);
                } catch (e) {
                    console.error(`   ❌ Erro no lote de update ${i}: ${e.message}`);
                }
            }
            console.log(`\n✅ Total processados: ${processed}`);
        }

        const countAfter = await Record.countDocuments();
        console.log(`\n📊 Registros no banco ao final: ${countAfter}`);
        console.log('🎉 Atualização finalizada com sucesso!');

    } catch (error) {
        console.error('❌ Erro fatal:', error);
    } finally {
        await mongoose.connection.close();
        process.exit(0);
    }
}

main();
