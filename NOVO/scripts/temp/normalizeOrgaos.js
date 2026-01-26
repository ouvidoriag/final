import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

async function normalizeOrgaos() {
    try {
        const mongoUrl = process.env.MONGODB_ATLAS_URL || process.env.DATABASE_URL;

        if (!mongoUrl) {
            console.error('❌ Variável de ambiente MONGODB_ATLAS_URL ou DATABASE_URL não encontrada');
            process.exit(1);
        }

        console.log('🔌 Conectando ao MongoDB Atlas...');
        await mongoose.connect(mongoUrl);
        console.log('✅ Conectado com sucesso!\n');

        const db = mongoose.connection.db;
        const records = db.collection('records');

        console.log('📊 NORMALIZAÇÃO DE ÓRGÃOS/SECRETARIAS\n');
        console.log('='.repeat(80));

        // 1. Normalizar FUNDEC
        console.log('\n1️⃣ Normalizando "Fundec" → "FUNDEC"...');

        const fundecCount = await records.countDocuments({ orgaos: 'Fundec' });
        console.log(`   Registros encontrados com "Fundec": ${fundecCount}`);

        if (fundecCount > 0) {
            const result1 = await records.updateMany(
                { orgaos: 'Fundec' },
                { $set: { orgaos: 'FUNDEC' } }
            );
            console.log(`   ✅ ${result1.modifiedCount} registros atualizados`);
        } else {
            console.log('   ℹ️  Nenhum registro para atualizar');
        }

        // 2. Normalizar Secretaria de Comunicação Social e relacionados
        console.log('\n2️⃣ Normalizando múltiplos órgãos para nome unificado...');

        const nomeUnificado = 'Secretaria de Comunicação Social, Relações Públicas, Trabalho e Emprego e Renda';
        const orgaosParaUnificar = [
            'Emprego e Renda',
            'Relações Públicas',
            'Secretaria de Comunicação Social',
            'Trabalho'
        ];

        let totalModified = 0;

        for (const orgao of orgaosParaUnificar) {
            const count = await records.countDocuments({ orgaos: orgao });
            console.log(`   Registros com "${orgao}": ${count}`);

            if (count > 0) {
                const result = await records.updateMany(
                    { orgaos: orgao },
                    { $set: { orgaos: nomeUnificado } }
                );
                console.log(`   ✅ ${result.modifiedCount} registros atualizados`);
                totalModified += result.modifiedCount;
            }
        }

        console.log(`\n   📊 Total de registros unificados: ${totalModified}`);

        // 3. Verificar resultado final
        console.log('\n3️⃣ Verificando resultado da normalização...\n');

        const orgaosUnicos = await records.aggregate([
            {
                $match: {
                    orgaos: { $exists: true, $ne: null, $ne: '' }
                }
            },
            {
                $group: {
                    _id: '$orgaos',
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { count: -1 }
            }
        ]).toArray();

        console.log('📋 Órgãos únicos após normalização:\n');
        orgaosUnicos.forEach((item, index) => {
            console.log(`${index + 1}. ${item._id}: ${item.count} registros`);
        });

        console.log('\n' + '='.repeat(80));
        console.log(`\n✅ Normalização concluída!`);
        console.log(`   Total de órgãos únicos: ${orgaosUnicos.length}`);
        console.log(`   Total de registros: ${orgaosUnicos.reduce((sum, item) => sum + item.count, 0)}`);

        await mongoose.disconnect();
        console.log('\n🔌 Desconectado do MongoDB\n');
        process.exit(0);

    } catch (error) {
        console.error('❌ Erro ao normalizar órgãos:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

normalizeOrgaos();
