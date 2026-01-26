import dotenv from 'dotenv';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

dotenv.config();

async function extractSecretariasInfo() {
    try {
        const mongoUrl = process.env.MONGODB_ATLAS_URL || process.env.DATABASE_URL;

        console.log('🔌 Conectando ao MongoDB Atlas...');
        await mongoose.connect(mongoUrl);
        console.log('✅ Conectado!\n');

        const db = mongoose.connection.db;
        const secretariasInfo = db.collection('secretarias_info');

        console.log('📊 Extraindo informações das secretarias...\n');

        const secretarias = await secretariasInfo.find({})
            .sort({ name: 1 })
            .toArray();

        console.log(`Total de secretarias encontradas: ${secretarias.length}\n`);
        console.log('='.repeat(80));

        let txtContent = `INFORMAÇÕES DAS SECRETARIAS
Ouvidoria Geral - Duque de Caxias
Gerado em: ${new Date().toLocaleString('pt-BR')}

${'='.repeat(80)}

Total de secretarias cadastradas: ${secretarias.length}

${'='.repeat(80)}

`;

        secretarias.forEach((s, index) => {
            const nome = s.name || s.acronym || 'Não informado';
            const sigla = s.acronym || 'N/A';
            const email = s.email || 'Não informado';
            const emailAlt = s.alternateEmail || 'N/A';
            const telefone = s.phone || 'Não informado';
            const telefoneAlt = s.phoneAlt || 'N/A';
            const endereco = s.address || 'Não informado';
            const bairro = s.bairro || 'N/A';
            const distrito = s.district || 'N/A';
            const observacoes = s.notes || 'N/A';

            console.log(`\n${index + 1}. ${nome}`);
            console.log(`   Sigla: ${sigla}`);
            console.log(`   Telefone: ${telefone}`);
            console.log(`   Endereço: ${endereco}`);
            console.log('-'.repeat(80));

            txtContent += `
${index + 1}. ${nome.toUpperCase()}
${'-'.repeat(80)}

SIGLA: ${sigla}
DISTRITO: ${distrito}

CONTATOS:
  Email Principal: ${email}
  Email Alternativo: ${emailAlt}
  Telefone: ${telefone}
  Telefone Alternativo: ${telefoneAlt}

LOCALIZAÇÃO:
  Endereço: ${endereco}
  Bairro: ${bairro}

OBSERVAÇÕES: ${observacoes}

${'='.repeat(80)}

`;
        });

        // Salvar arquivo TXT
        const outputDir = path.join(process.cwd(), 'NOVO', 'docs');
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const txtPath = path.join(outputDir, 'secretarias_completo.txt');
        fs.writeFileSync(txtPath, txtContent, 'utf8');
        console.log(`\n✅ Arquivo TXT salvo em: ${txtPath}`);

        // Gerar também versão resumida (apenas nome, telefone e endereço)
        let resumoContent = `SECRETARIAS - RESUMO (Nome, Telefone, Endereço)
Gerado em: ${new Date().toLocaleString('pt-BR')}

${'='.repeat(80)}

`;

        secretarias.forEach((s, index) => {
            const nome = s.name || s.acronym || 'Não informado';
            const telefone = s.phone || 'Não informado';
            const endereco = s.address || 'Não informado';

            resumoContent += `${index + 1}. ${nome}
   Telefone: ${telefone}
   Endereço: ${endereco}

`;
        });

        const resumoPath = path.join(outputDir, 'secretarias_resumo.txt');
        fs.writeFileSync(resumoPath, resumoContent, 'utf8');
        console.log(`✅ Arquivo RESUMO salvo em: ${resumoPath}`);

        await mongoose.disconnect();
        console.log('\n🔌 Desconectado do MongoDB\n');
        process.exit(0);

    } catch (error) {
        console.error('❌ Erro:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

extractSecretariasInfo();
