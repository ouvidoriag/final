import 'dotenv/config';
import mongoose from 'mongoose';
import { initializeDatabase } from '../../src/config/database.js';
import Record from '../../src/models/Record.model.js';

async function main() {
    try {
        await initializeDatabase(process.env.MONGODB_ATLAS_URL || process.env.DATABASE_URL);

        console.log('🔍 Inspecting 5 recent records...');
        const records = await Record.find().sort({ _id: -1 }).limit(5).lean();

        records.forEach(r => {
            console.log('--------------------------------------------------');
            console.log(`Protocolo: ${r.protocolo}`);
            console.log(`Data Criação Original: '${r.dataDaCriacao}'`);
            console.log(`Data Criação ISO:      '${r.dataCriacaoIso}'`);
            console.log(`Data Conclusão Original: '${r.dataDaConclusao}'`);
            console.log(`Data Conclusão ISO:      '${r.dataConclusaoIso}'`);
        });

        console.log('--------------------------------------------------');
    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.connection.close();
    }
}

main();
