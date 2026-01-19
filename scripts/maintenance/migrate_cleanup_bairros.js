import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Record from '../../src/models/Record.model.js';
import { initializeDatabase } from '../../src/config/database.js';

// Load .env
dotenv.config();

/**
 * Normaliza um campo string
 */
function cleanString(str) {
    if (!str || str === '-' || str === '' || str === 'null' || str === 'undefined') return null;
    const cleaned = String(str).trim();
    return cleaned || null;
}

/**
 * Extrai e limpa o nome do bairro
 */
function cleanBairro(rawBairro, rawEndereco) {
    let bairro = cleanString(rawBairro);
    const endereco = cleanString(rawEndereco);

    // Helper to parse address string format "Street - Neighborhood, City"
    const parseAddress = (str) => {
        if (!str || !str.includes(' - ')) return null;

        const parts = str.split(' - ');
        // Take the part after the first " - "
        let candidate = parts[1];

        if (candidate) {
            // It might be followed by ", Duque de Caxias" or just ","
            if (candidate.includes(',')) {
                candidate = candidate.split(',')[0];
            }
            // Or followed by " - " again (rare but possible)
            if (candidate.includes(' - ')) {
                candidate = candidate.split(' - ')[0];
            }
            return candidate.trim();
        }
        return null;
    };

    // 1. Tentar parsear o próprio campo Bairro se ele parecer um endereço completo
    if (bairro && bairro.includes(' - ')) {
        const extracted = parseAddress(bairro);
        if (extracted && extracted.length > 2 && isNaN(extracted.replace(/\D/g, ''))) {
            return extracted;
        }
    }

    // 2. Se bairro vazio ou inválido (ainda contém endereço), tentar extrair do campo Endereço
    if ((!bairro || bairro === "Não informado") && endereco && endereco.includes(' - ')) {
        const extracted = parseAddress(endereco);
        if (extracted && extracted.length > 2 && isNaN(extracted.replace(/\D/g, ''))) {
            return extracted;
        }
    }

    // 3. Se não conseguiu extrair nada melhor mas já tem um valor, manter (exceto se for endereço sujo)
    if (bairro) {
        // Se o bairro for muito longo e contiver números e vírgulas, provavelmente ainda está sujo => descarta
        if (bairro.length > 40 && bairro.includes(',')) {
            return "Não informado";
        }
        return bairro;
    }

    return "Não informado";
}

async function migrate() {
    try {
        const mongoUrl = process.env.MONGODB_ATLAS_URL || process.env.DATABASE_URL;
        if (!mongoUrl) {
            throw new Error('❌ MONGODB_ATLAS_URL ou DATABASE_URL não definido no .env');
        }

        await mongoose.connect(mongoUrl);
        console.log('✅ Conectado ao banco de dados');

        console.log('🔍 Buscando registros...');
        const cursor = Record.find({}).cursor();

        let processed = 0;
        let updated = 0;

        for (let record = await cursor.next(); record != null; record = await cursor.next()) {
            processed++;

            const oldBairro = record.bairro;
            const endereco = record.endereco || (record.data ? record.data.endereco : null);

            // Apply logic
            const newBairro = cleanBairro(oldBairro, endereco);

            let changed = false;

            // Update top-level field
            if (newBairro !== oldBairro) {
                record.bairro = newBairro;
                changed = true;
            }

            // Update nested data field if it exists and differs
            if (record.data && record.data.bairro !== newBairro) {
                record.data.bairro = newBairro;
                record.markModified('data');
                changed = true;
            }

            if (changed) {
                await record.save();
                updated++;
                if (updated % 100 === 0) console.log(`📦 Atualizados: ${updated}`);
            }

            if (processed % 1000 === 0) console.log(`🔄 Processados: ${processed}`);
        }

        console.log(`\n🎉 Migração concluída!`);
        console.log(`TOTAL Processados: ${processed}`);
        console.log(`TOTAL Atualizados: ${updated}`);

    } catch (error) {
        console.error('❌ Erro na migração:', error);
    } finally {
        await mongoose.disconnect();
        console.log('👋 Desconectado.');
    }
}

migrate();
