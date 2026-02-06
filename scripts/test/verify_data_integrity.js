import 'dotenv/config';
import mongoose from 'mongoose';
import { initializeDatabase } from '../../src/config/database.js';
import Record from '../../src/models/Record.model.js';

async function main() {
    try {
        await initializeDatabase(process.env.MONGODB_ATLAS_URL || process.env.DATABASE_URL);

        console.log('\n📊 Verificando integridade dos dados (Amostra de 5 registros recentes)...');
        console.log('--------------------------------------------------');

        const records = await Record.find({
            dataCriacaoIso: { $ne: null },
            tempoDeResolucaoEmDias: { $exists: true }
        }).sort({ _id: -1 }).limit(5).lean();

        if (records.length === 0) {
            console.log('❌ Nenhum registro encontrado com dados completos!');
        }

        records.forEach(r => {
            console.log(`🆔 Protocolo: ${r.protocolo}`);
            console.log(`📅 Criação ISO:   ${r.dataCriacaoIso}`);
            console.log(`📅 Conclusão ISO: ${r.dataConclusaoIso || 'Em andamento'}`);
            console.log(`⏱️ Tempo (Dias):  ${r.tempoDeResolucaoEmDias}`);
            console.log('--------------------------------------------------');
        });

        const totalComDatas = await Record.countDocuments({ dataCriacaoIso: { $ne: null } });
        const totalComTempo = await Record.countDocuments({ tempoDeResolucaoEmDias: { $ne: null } });

        console.log(`\n📈 Totais:`);
        console.log(`   - Registros com Data ISO: ${totalComDatas}`);
        console.log(`   - Registros com Tempo Calculado: ${totalComTempo}`);

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.connection.close();
    }
}

main();
