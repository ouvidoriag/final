import fetch from 'node-fetch';
import { wrapper } from 'axios-cookiejar-support';
import { CookieJar } from 'tough-cookie';
import axios from 'axios';

const jar = new CookieJar();
const client = wrapper(axios.create({ jar }));

const BASE_URL = 'http://localhost:3001';

async function testDynamicQuery() {
    console.log('🧪 Iniciando teste de Query Dinâmica...');

    // 0. Test connectivity
    console.log('📡 Testing connectivity...');
    try {
        const health = await axios.get(`${BASE_URL}/health`);
        console.log('✅ Health check:', health.data);
    } catch (e) {
        console.error('❌ Health check failed:', e.message);
        process.exit(1);
    }

    // 1. Login
    console.log('🔑 Realizando login...');
    try {
        await client.post(`${BASE_URL}/api/auth/login`, {
            username: 'master',
            password: 'ouv2025'
        });
        console.log('✅ Login realizado com sucesso.');
    } catch (error) {
        console.error('❌ Falha no login:', error.message);
        process.exit(1);
    }

    // 2. Enviar pergunta complexa
    const query = "Ranking de bairros com mais reclamações de saúde";
    console.log(`\n🗣️ Enviando pergunta: "${query}"`);

    try {
        const response = await client.post(`${BASE_URL}/api/chat/messages`, {
            text: query,
            sender: 'user',
            context: 'ouvidoria'
        });

        const data = response.data;

        if (data && data.response) {
            console.log('\n✅ Resposta recebida da API.');
            console.log('📝 Resposta CORA:', data.response.substring(0, 300) + '...');

            // Verificar se houve execução dinâmica
            if (data.response.includes('ANÁLISE AVANÇADA') || data.response.includes('QUERY DINÂMICA')) {
                console.log('\n🚀 SUCESSO! A resposta contém indicativos de Query Dinâmica.');
            } else {
                console.log('\n⚠️ AVISO: A resposta parece genérica. Verifique os logs do servidor para confirmar se o pipeline rodou.');
            }
        } else {
            console.error('❌ Resposta inválida da API:', data);
        }

    } catch (error) {
        console.error('❌ Erro na requisição do chat:', error.message);
        if (error.response) {
            console.error('   Status:', error.response.status);
            console.error('   Data:', error.response.data);
        }
    }
}

testDynamicQuery();
