import dotenv from 'dotenv';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

dotenv.config();

async function forceExtractSecretarias() {
    try {
        const mongoUrl = process.env.MONGODB_ATLAS_URL || process.env.DATABASE_URL;

        console.log('🔌 Conectando ao MongoDB Atlas...');
        await mongoose.connect(mongoUrl);
        console.log('✅ Conectado!\n');

        const db = mongoose.connection.db;
        const records = db.collection('records');

        console.log('📊 Extraindo órgãos DIRETAMENTE do banco...\n');

        const orgaos = await records.aggregate([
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

        console.log(`Total de órgãos únicos: ${orgaos.length}\n`);
        orgaos.forEach((item, index) => {
            console.log(`${index + 1}. "${item._id}": ${item.count} registros`);
        });

        await mongoose.disconnect();
        process.exit(0);

    } catch (error) {
        console.error('❌ Erro:', error.message);
        process.exit(1);
    }
}

forceExtractSecretarias();
