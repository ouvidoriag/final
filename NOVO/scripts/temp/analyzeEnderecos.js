import fs from 'fs';
import path from 'path';

// Ler o arquivo JSON
const jsonPath = path.join(process.cwd(), 'NOVO', 'docs', 'secretarias_enderecos.json');
const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

console.log('📊 ANÁLISE ESTATÍSTICA - SECRETARIAS E ENDEREÇOS\n');
console.log('='.repeat(80));

// Estatísticas gerais
const totalOrgaos = data.length;
const totalRegistros = data.reduce((sum, item) => sum + item.totalRegistros, 0);
const totalEnderecos = data.reduce((sum, item) => sum + item.enderecos.length, 0);

console.log(`\n📋 RESUMO GERAL:`);
console.log(`   Total de órgãos/secretarias: ${totalOrgaos}`);
console.log(`   Total de registros no banco: ${totalRegistros.toLocaleString('pt-BR')}`);
console.log(`   Total de endereços únicos encontrados: ${totalEnderecos}`);

// Análise de endereços
const comEndereco = data.filter(item => item.enderecos.length > 0);
const semEndereco = data.filter(item => item.enderecos.length === 0);

const registrosComEndereco = comEndereco.reduce((sum, item) => sum + item.totalRegistros, 0);
const registrosSemEndereco = semEndereco.reduce((sum, item) => sum + item.totalRegistros, 0);

console.log(`\n✅ COM ENDEREÇO:`);
console.log(`   Órgãos com endereço: ${comEndereco.length} (${((comEndereco.length / totalOrgaos) * 100).toFixed(1)}%)`);
console.log(`   Registros com endereço: ${registrosComEndereco.toLocaleString('pt-BR')} (${((registrosComEndereco / totalRegistros) * 100).toFixed(1)}%)`);

console.log(`\n❌ SEM ENDEREÇO:`);
console.log(`   Órgãos sem endereço: ${semEndereco.length} (${((semEndereco.length / totalOrgaos) * 100).toFixed(1)}%)`);
console.log(`   Registros sem endereço: ${registrosSemEndereco.toLocaleString('pt-BR')} (${((registrosSemEndereco / totalRegistros) * 100).toFixed(1)}%)`);

// Listar órgãos sem endereço
if (semEndereco.length > 0) {
    console.log(`\n📝 ÓRGÃOS SEM ENDEREÇO:`);
    semEndereco.forEach((item, index) => {
        console.log(`   ${index + 1}. ${item.orgao} - ${item.totalRegistros} registros`);
    });
}

// Análise de múltiplos endereços
const comMultiplosEnderecos = data.filter(item => item.enderecos.length > 1);
console.log(`\n🏢 MÚLTIPLOS ENDEREÇOS:`);
console.log(`   Órgãos com múltiplos endereços: ${comMultiplosEnderecos.length}`);

// Top 5 com mais endereços
const top5Enderecos = [...data]
    .sort((a, b) => b.enderecos.length - a.enderecos.length)
    .slice(0, 5);

console.log(`\n🏆 TOP 5 - MAIS ENDEREÇOS:`);
top5Enderecos.forEach((item, index) => {
    console.log(`   ${index + 1}. ${item.orgao}: ${item.enderecos.length} endereços`);
});

// Top 5 com mais registros
const top5Registros = [...data]
    .sort((a, b) => b.totalRegistros - a.totalRegistros)
    .slice(0, 5);

console.log(`\n🏆 TOP 5 - MAIS REGISTROS:`);
top5Registros.forEach((item, index) => {
    console.log(`   ${index + 1}. ${item.orgao}: ${item.totalRegistros.toLocaleString('pt-BR')} registros`);
});

// Média de endereços por órgão
const mediaEnderecos = (totalEnderecos / totalOrgaos).toFixed(2);
console.log(`\n📈 MÉDIAS:`);
console.log(`   Média de endereços por órgão: ${mediaEnderecos}`);
console.log(`   Média de registros por órgão: ${(totalRegistros / totalOrgaos).toFixed(0)}`);

console.log('\n' + '='.repeat(80));

// Gerar relatório em texto
const reportPath = path.join(process.cwd(), 'NOVO', 'docs', 'analise_enderecos.txt');
let report = `ANÁLISE ESTATÍSTICA - SECRETARIAS E ENDEREÇOS
Gerado em: ${new Date().toLocaleString('pt-BR')}

${'='.repeat(80)}

RESUMO GERAL:
- Total de órgãos/secretarias: ${totalOrgaos}
- Total de registros no banco: ${totalRegistros.toLocaleString('pt-BR')}
- Total de endereços únicos: ${totalEnderecos}

COM ENDEREÇO:
- Órgãos: ${comEndereco.length} (${((comEndereco.length / totalOrgaos) * 100).toFixed(1)}%)
- Registros: ${registrosComEndereco.toLocaleString('pt-BR')} (${((registrosComEndereco / totalRegistros) * 100).toFixed(1)}%)

SEM ENDEREÇO:
- Órgãos: ${semEndereco.length} (${((semEndereco.length / totalOrgaos) * 100).toFixed(1)}%)
- Registros: ${registrosSemEndereco.toLocaleString('pt-BR')} (${((registrosSemEndereco / totalRegistros) * 100).toFixed(1)}%)

ÓRGÃOS SEM ENDEREÇO:
${semEndereco.map((item, i) => `${i + 1}. ${item.orgao} - ${item.totalRegistros} registros`).join('\n')}

MÚLTIPLOS ENDEREÇOS:
- Órgãos com múltiplos endereços: ${comMultiplosEnderecos.length}

TOP 5 - MAIS ENDEREÇOS:
${top5Enderecos.map((item, i) => `${i + 1}. ${item.orgao}: ${item.enderecos.length} endereços`).join('\n')}

TOP 5 - MAIS REGISTROS:
${top5Registros.map((item, i) => `${i + 1}. ${item.orgao}: ${item.totalRegistros.toLocaleString('pt-BR')} registros`).join('\n')}

MÉDIAS:
- Média de endereços por órgão: ${mediaEnderecos}
- Média de registros por órgão: ${(totalRegistros / totalOrgaos).toFixed(0)}

${'='.repeat(80)}
`;

fs.writeFileSync(reportPath, report, 'utf8');
console.log(`\n✅ Relatório salvo em: ${reportPath}\n`);
