import 'dotenv/config';
import mongoose from 'mongoose';
import { executeDynamicQuery } from '../../src/utils/cora/coraQueryGenerator.js';

async function testGenerator() {
    console.log('🧪 Teste Unitário: Cora Query Generator');

    // 1. Conectar ao Banco
    console.log('🔌 Conectando ao MongoDB...');
    try {
        await mongoose.connect(process.env.MONGODB_ATLAS_URL);
        console.log('✅ Conectado!');
    } catch (e) {
        console.error('❌ Erro de conexão:', e);
        process.exit(1);
    }

    // 2. Testar Query Simples
    const query = "Quantas reclamações de iluminação pública no bairro Centro?";
    console.log(`\n🗣️ Testando Query: "${query}"`);

    try {
        const result = await executeDynamicQuery(query, 'ouvidoria');

        if (result.success) {
            console.log('\n✅ SUCESSO!');
            console.log('📄 Pipeline Gerado:', JSON.stringify(result.pipeline, null, 2));
            console.log(`📊 Registros encontrados: ${result.data.length}`);
            console.log('📝 Explicação:', result.explanation);
        } else {
            console.error('\n❌ FALHA:', result.reason);
            if (result.details) console.error('Detalhes:', result.details);
        }

    } catch (error) {
        console.error('❌ Erro na execução:', error);
    }

    // 3. Testar Query Complexa (Agregação)
    const query2 = "Qual o ranking de assuntos mais reclamados mês passado?";
    console.log(`\n🗣️ Testando Query 2 (Primeira vez - Geração): "${query2}"`);

    try {
        const start = Date.now();
        const result = await executeDynamicQuery(query2, 'ouvidoria');
        console.log(`⏱️ Tempo 1: ${(Date.now() - start)}ms`);

        if (result.success) {
            console.log('✅ SUCESSO (Gerado)!');
        } else {
            console.error('\n❌ FALHA:', result.reason);
        }

        console.log(`\n🗣️ Testando Query 2 (Segunda vez - Cache): "${query2}"`);
        const start2 = Date.now();
        const result2 = await executeDynamicQuery(query2, 'ouvidoria');
        console.log(`⏱️ Tempo 2: ${(Date.now() - start2)}ms`); // Deve ser muito menor

        if (result2.success) {
            console.log('✅ SUCESSO (Cache)!');
            if (result2.explanation.includes('Cache')) {
                console.log('🎯 Validação: Resposta veio do cache corretamente.');
            } else {
                console.log('⚠️ Aviso: Explicação não menciona cache (pode ser normal se não alterarmos a string explicação)');
                // Nota: no código anterior eu setei a explanation para "Resultado obtido via Cache..."
            }
        }

    } catch (error) {
        console.error('❌ Erro na execução 2:', error);
    }

    await mongoose.disconnect();
    console.log('\n👋 Fim dos testes.');
}

testGenerator();
