import dotenv from 'dotenv';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

dotenv.config();

async function extractSecretarias() {
    try {
        const mongoUrl = process.env.MONGODB_ATLAS_URL || process.env.DATABASE_URL;

        if (!mongoUrl) {
            console.error('❌ Variável de ambiente MONGODB_ATLAS_URL ou DATABASE_URL não encontrada');
            process.exit(1);
        }

        console.log('🔌 Conectando ao MongoDB Atlas...');
        await mongoose.connect(mongoUrl);
        console.log('✅ Conectado com sucesso!\n');

        const db = mongoose.connection.db;
        const records = db.collection('records');

        console.log('📊 Extraindo órgãos/secretarias e endereços...\n');

        // O campo é "orgaos" e pode conter múltiplos órgãos separados por vírgula
        const dados = await records.aggregate([
            {
                $match: {
                    orgaos: { $exists: true, $ne: null, $ne: '' }
                }
            },
            {
                $project: {
                    orgaos: 1,
                    endereco: 1,
                    responsavel: 1
                }
            },
            {
                $group: {
                    _id: '$orgaos',
                    endereco: { $first: '$endereco' },
                    enderecos: { $addToSet: '$endereco' },
                    responsaveis: { $addToSet: '$responsavel' },
                    totalRegistros: { $sum: 1 }
                }
            },
            {
                $sort: { _id: 1 }
            }
        ]).toArray();

        console.log(`📋 Total de órgãos/secretarias encontrados: ${dados.length}\n`);
        console.log('='.repeat(80));

        // Processar para separar múltiplos órgãos
        const orgaosUnicos = new Map();

        dados.forEach(item => {
            // Alguns registros podem ter múltiplos órgãos separados por vírgula
            const orgaosList = item._id.split(',').map(o => o.trim());

            orgaosList.forEach(orgao => {
                if (!orgaosUnicos.has(orgao)) {
                    orgaosUnicos.set(orgao, {
                        orgao: orgao,
                        enderecos: new Set(),
                        responsaveis: new Set(),
                        totalRegistros: 0
                    });
                }

                const entry = orgaosUnicos.get(orgao);
                item.enderecos.forEach(e => {
                    if (e && e !== 'Não informado') entry.enderecos.add(e);
                });
                item.responsaveis.forEach(r => {
                    if (r && r !== 'Não informado') entry.responsaveis.add(r);
                });
                entry.totalRegistros += item.totalRegistros;
            });
        });

        // Converter para array e ordenar
        const resultado = Array.from(orgaosUnicos.values())
            .sort((a, b) => a.orgao.localeCompare(b.orgao));

        console.log(`📋 Total de órgãos/secretarias únicos: ${resultado.length}\n`);

        resultado.forEach((item, index) => {
            console.log(`\n${index + 1}. ÓRGÃO/SECRETARIA: ${item.orgao}`);

            const enderecosArray = Array.from(item.enderecos);
            if (enderecosArray.length > 0) {
                console.log(`   Endereço(s):`);
                enderecosArray.forEach(end => {
                    console.log(`      - ${end}`);
                });
            } else {
                console.log(`   Endereço: Não informado`);
            }

            const responsaveisArray = Array.from(item.responsaveis);
            if (responsaveisArray.length > 0 && responsaveisArray.length <= 5) {
                console.log(`   Responsável(is):`);
                responsaveisArray.forEach(resp => {
                    console.log(`      - ${resp}`);
                });
            }

            console.log(`   Total de registros: ${item.totalRegistros}`);
            console.log('-'.repeat(80));
        });

        // Criar diretório se não existir
        const outputDir = path.join(process.cwd(), 'NOVO', 'docs');
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const outputPath = path.join(outputDir, 'secretarias_enderecos.json');

        const output = resultado.map(item => ({
            orgao: item.orgao,
            enderecos: Array.from(item.enderecos),
            enderecoPrincipal: Array.from(item.enderecos)[0] || 'Não informado',
            responsaveis: Array.from(item.responsaveis).slice(0, 10), // Limitar a 10
            totalRegistros: item.totalRegistros
        }));

        fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf8');
        console.log(`\n✅ Dados JSON salvos em: ${outputPath}`);

        // Criar também um documento Markdown formatado
        const mdPath = path.join(outputDir, 'secretarias_enderecos.md');
        let mdContent = `# Secretarias e Órgãos - Endereços\n\n`;
        mdContent += `> Documento gerado automaticamente em ${new Date().toLocaleString('pt-BR')}\n\n`;
        mdContent += `**Total de órgãos/secretarias:** ${resultado.length}\n\n`;
        mdContent += `---\n\n`;

        resultado.forEach((item, index) => {
            mdContent += `## ${index + 1}. ${item.orgao}\n\n`;

            const enderecosArray = Array.from(item.enderecos);
            if (enderecosArray.length > 0) {
                mdContent += `**Endereço(s):**\n`;
                enderecosArray.forEach(end => {
                    mdContent += `- ${end}\n`;
                });
            } else {
                mdContent += `**Endereço:** Não informado\n`;
            }

            mdContent += `\n**Total de registros:** ${item.totalRegistros}\n\n`;
            mdContent += `---\n\n`;
        });

        fs.writeFileSync(mdPath, mdContent, 'utf8');
        console.log(`✅ Documento Markdown salvo em: ${mdPath}`);

        await mongoose.disconnect();
        console.log('\n🔌 Desconectado do MongoDB');
        process.exit(0);

    } catch (error) {
        console.error('❌ Erro ao extrair secretarias:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

extractSecretarias();
