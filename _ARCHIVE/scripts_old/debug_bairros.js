import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env from project root
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function debugBairros() {
    try {
        if (!process.env.MONGODB_ATLAS_URL) {
            console.error('❌ MONGODB_ATLAS_URL not defined');
            process.exit(1);
        }

        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_ATLAS_URL);
        console.log('✅ Connected.');

        // Define generic schema for introspection
        const RecordSchema = new mongoose.Schema({}, { strict: false, collection: 'records' });
        const Record = mongoose.model('RecordDebug', RecordSchema);

        // 1. Analyze "Bairro" field samples (look inside 'data.bairro' and top-level 'bairro')
        console.log('\n🔍 Sampling "data.bairro" field (distinct, top 10):');
        const bairros = await Record.aggregate([
            { $project: { bairro: { $ifNull: ["$bairro", "$data.bairro"] } } },
            { $match: { bairro: { $exists: true, $ne: "" } } },
            { $group: { _id: "$bairro", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);
        console.table(bairros);

        // 2. Analyze "Não informado" records that MIGHT have a unit
        console.log('\n🔍 Analyzing records with missing Bairro BUT valid Unidade (Sample 10):');
        const recordsWithUnit = await Record.find({
            $or: [
                { "data.bairro": { $exists: false } },
                { "data.bairro": null },
                { "data.bairro": "" },
                { "data.bairro": "Não informado" }
            ],
            "data.unidade": { $exists: true, $ne: "Não é uma unidade de saúde" }
        }).limit(10).lean();

        if (recordsWithUnit.length === 0) {
            console.log("No records found with missing Bairro and valid Unidade.");
        }

        recordsWithUnit.forEach((r, i) => {
            const d = r.data || {};
            const bairro = d.bairro;
            const unidade = d.unidade;
            const secretaria = d.secretaria;

            console.log(`\nRecord #${i + 1}:`);
            console.log(`  Bairro: "${bairro}"`);
            console.log(`  Unidade: "${unidade}"`);
            console.log(`  Secretaria: "${secretaria}"`);
        });

        // Count potential fixes
        const potentialFixes = await Record.countDocuments({
            $or: [
                { "data.bairro": { $exists: false } },
                { "data.bairro": "Não informado" },
                { "data.bairro": null },
                { "data.bairro": "" }
            ],
            "data.unidade": { $exists: true, $ne: "Não é uma unidade de saúde" }
        });

        console.log(`\n📉 Potential records to fix using Unidade: ${potentialFixes}`);
        // This closing parenthesis was extra in the provided snippet, removing it.

        // 3. Count correlation
        const totalNaoInformado = await Record.countDocuments({
            $or: [
                { "data.bairro": "Não informado" }, { "bairro": "Não informado" },
                { "data.bairro": "Não Informado" }, { "bairro": "Não Informado" }
            ]
        });

        // Check association with 'SAUDE'
        const naoInformadoSaude = await Record.countDocuments({
            $or: [
                { "data.bairro": "Não informado" }, { "bairro": "Não informado" },
                { "data.bairro": "Não Informado" }, { "bairro": "Não Informado" }
            ],
            $or: [
                { "data.secretaria": "SAUDE" }, { "secretaria": "SAUDE" },
                { "data.secretaria": "SMS" }, { "secretaria": "SMS" }
            ]
        });

        const naoInformadoComUnidade = await Record.countDocuments({
            $or: [
                { "data.bairro": "Não informado" }, { "bairro": "Não informado" },
                { "data.bairro": "Não Informado" }, { "bairro": "Não Informado" }
            ],
            $or: [
                { "data.unidade": { $exists: true, $ne: "" } }, { "unidade": { $exists: true, $ne: "" } },
                { "data.unidadeSaude": { $exists: true, $ne: "" } }
            ]
        });

        console.log(`\n📊 Stats for Unknown Neighborhoods:`);
        console.log(`  Total 'Não informado': ${totalNaoInformado}`);
        console.log(`  With Unidade/Local: ${naoInformadoComUnidade} (${totalNaoInformado ? ((naoInformadoComUnidade / totalNaoInformado) * 100).toFixed(1) : 0}%)`);
        console.log(`  In 'SAUDE': ${naoInformadoSaude} (${totalNaoInformado ? ((naoInformadoSaude / totalNaoInformado) * 100).toFixed(1) : 0}%)`);

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
        console.log('👋 Disconnected.');
    }
}

debugBairros();
