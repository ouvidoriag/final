/**
 * Script de Teste Específico - Tema por Mês
 * 
 * Verificando se o novo pipeline de Tema por Mês está funcionando corretamente
 */

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3000';

async function testTemaMes() {
    console.log('▶ Testando agregação por Tema e Mês...');

    try {
        const url = `${BASE_URL}/api/aggregate/count-by-status-mes?field=Tema`;
        const response = await fetch(url);

        if (!response.ok) {
            console.error(`✗ Erro HTTP: ${response.status}`);
            const text = await response.text();
            console.error(`  Resposta: ${text.substring(0, 200)}`);
            return;
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            console.error('✗ Erro: Resposta não é um array');
            console.log(data);
            return;
        }

        console.log(`✓ Recebidos ${data.length} registros de Tema/Mês`);

        if (data.length > 0) {
            console.log('  Amostra do primeiro registro:');
            console.log(JSON.stringify(data[0], null, 2));

            // Verificar campos obrigatórios
            const item = data[0];
            const hasRequired = ('month' in item) && ('count' in item) && ('tema' in item || 'theme' in item);

            if (hasRequired) {
                console.log('✅ Estrutura de dados válida!');
            } else {
                console.error('✗ Estrutura de dados INVÁLIDA!');
            }

            // Comparar com nomes minúsculos
            const urlLower = `${BASE_URL}/api/aggregate/count-by-status-mes?field=tema`;
            const responseLower = await fetch(urlLower);
            const dataLower = await responseLower.json();
            console.log(`✓ Recebidos ${dataLower.length} registros com campo 'tema' (minúsculo)`);
        } else {
            console.warn('⚠️ Nenhum dado retornado. Verifique se há registros no banco.');
        }

    } catch (error) {
        console.error('✗ Erro fatal no teste:', error.message);
    }
}

testTemaMes();
