import 'dotenv/config';
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3000';

async function testTemaMes() {
    console.log('▶ Testando agregação por Tema e Mês com autenticação...');

    try {
        // 1. Fazer LOGIN
        console.log('🔄 Fazendo login...');
        const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'admin', password: 'admin123' })
        });

        if (!loginRes.ok) {
            console.error('✗ Erro no login');
            return;
        }

        // Obter cookie de sessão
        const cookie = loginRes.headers.get('set-cookie');
        console.log('✅ Login realizado com sucesso!');

        // 2. Testar Agregação
        console.log('🔄 Buscando dados de Tema por Mês...');
        const url = `${BASE_URL}/api/aggregate/count-by-status-mes?field=Tema`;
        const response = await fetch(url, {
            headers: { 'Cookie': cookie }
        });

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

            const item = data[0];
            const hasRequired = ('month' in item) && ('count' in item) && ('tema' in item || 'theme' in item);

            if (hasRequired) {
                console.log('✅ Estrutura de dados válida!');
            } else {
                console.error('✗ Estrutura de dados INVÁLIDA!');
            }
        } else {
            console.warn('⚠️ Nenhum dado retornado do banco de dados.');
        }

    } catch (error) {
        console.error('✗ Erro fatal no teste:', error.message);
    }
}

testTemaMes();
