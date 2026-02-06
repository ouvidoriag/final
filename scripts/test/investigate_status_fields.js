/**
 * Script para investigar campos de status/etapa nos registros
 */

import mongoose from 'mongoose';
import Record from '../../src/models/Record.model.js';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_ATLAS_URL || process.env.MONGODB_URI;

async function investigateStatusFields() {
    try {
        console.log('🔍 Conectando ao MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Conectado!');

        // Buscar um registro de amostra
        const sample = await Record.findOne({}).lean();

        console.log('\n📋 Campos disponíveis no registro:');
        console.log(Object.keys(sample).sort().join(', '));

        // Buscar campos relacionados a status/etapa
        console.log('\n🔍 Campos relacionados a status/etapa:');
        const statusFields = Object.keys(sample).filter(key =>
            key.toLowerCase().includes('status') ||
            key.toLowerCase().includes('etapa') ||
            key.toLowerCase().includes('caixa') ||
            key.toLowerCase().includes('fase')
        );

        statusFields.forEach(field => {
            console.log(`  - ${field}: ${JSON.stringify(sample[field])}`);
        });

        // Verificar campo 'data' (JSON do Colab)
        if (sample.data && typeof sample.data === 'object') {
            console.log('\n📦 Campos dentro de "data":');
            const dataKeys = Object.keys(sample.data);
            console.log(dataKeys.join(', '));

            const statusDataFields = dataKeys.filter(key =>
                key.toLowerCase().includes('status') ||
                key.toLowerCase().includes('etapa') ||
                key.toLowerCase().includes('caixa') ||
                key.toLowerCase().includes('fase')
            );

            console.log('\n🔍 Campos de status dentro de "data":');
            statusDataFields.forEach(field => {
                console.log(`  - data.${field}: ${JSON.stringify(sample.data[field])}`);
            });
        }

        // Buscar exemplos de diferentes status
        console.log('\n📊 Exemplos de diferentes status:');
        const statuses = await Record.aggregate([
            { $group: { _id: '$statusDemanda', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 20 }
        ]);

        statuses.forEach(s => {
            console.log(`  - "${s._id}": ${s.count} registros`);
        });

        // Buscar no campo data.etapa_atual se existir
        console.log('\n🔍 Verificando data.etapa_atual:');
        const etapas = await Record.aggregate([
            { $match: { 'data.etapa_atual': { $exists: true } } },
            { $group: { _id: '$data.etapa_atual', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 20 }
        ]);

        if (etapas.length > 0) {
            console.log('✅ Campo data.etapa_atual encontrado!');
            etapas.forEach(e => {
                console.log(`  - "${e._id}": ${e.count} registros`);
            });
        } else {
            console.log('⚠️ Campo data.etapa_atual não encontrado');
        }

        await mongoose.disconnect();
        console.log('\n✅ Investigação concluída!');
    } catch (error) {
        console.error('❌ Erro:', error);
        process.exit(1);
    }
}

investigateStatusFields();
