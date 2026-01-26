import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

async function verificarNormalizacao() {
    try {
        const mongoUrl = process.env.MONGODB_ATLAS_URL || process.env.DATABASE_URL;

        await mongoose.connect(mongoUrl);
        console.log('✅ Conectado ao MongoDB\n');

        const db = mongoose.connection.db;
        const records = db.collection('records');

        // Verificar se ainda existem os nomes antigos
        const checks = [
            { nome: 'Emprego e Renda', count: await records.countDocuments({ orgaos: 'Emprego e Renda' }) },
            { nome: 'Relações Públicas', count: await records.countDocuments({ orgaos: 'Relações Públicas' }) },
            { nome: 'Secretaria de Comunicação Social', count: await records.countDocuments({ orgaos: 'Secretaria de Comunicação Social' }) },
            { nome: 'Trabalho', count: await records.countDocuments({ orgaos: 'Trabalho' }) },
            { nome: 'Fundec', count: await records.countDocuments({ orgaos: 'Fundec' }) },
            { nome: 'FUNDEC', count: await records.countDocuments({ orgaos: 'FUNDEC' }) },
            {
                nome: 'Secretaria de Comunicação Social, Relações Públicas, Trabalho, Emprego e Renda',
                count: await records.countDocuments({ orgaos: 'Secretaria de Comunicação Social, Relações Públicas, Trabalho, Emprego e Renda' })
            }
        ];

        console.log('📊 VERIFICAÇÃO DE NORMALIZAÇÃO:\n');
        checks.forEach(item => {
            const status = item.count > 0 ? '✅' : '❌';
            console.log(`${status} "${item.nome}": ${item.count} registros`);
        });

        await mongoose.disconnect();
        process.exit(0);

    } catch (error) {
        console.error('❌ Erro:', error.message);
        process.exit(1);
    }
}

verificarNormalizacao();
