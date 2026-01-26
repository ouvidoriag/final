/**
 * Script para remover comentários de legado Prisma
 * 
 * Este script remove comentários que mencionam "Prisma" mas não afeta o código funcional
 * Uso: node scripts/cleanup/remove-prisma-comments.js
 */

import fs from 'fs/promises';
import path from 'path';

const patternsToRemove = [
  /\* REFATORAÇÃO: Prisma → Mongoose[\s\S]*?\*\//g,
  /\/\*[\s\S]*?REFATORAÇÃO: Prisma[\s\S]*?\*\//g,
  /\/\/ REFATORAÇÃO: Prisma[\s\S]*?(?=\n)/g,
  /\/\*[\s\S]*?Substitui: Prisma[\s\S]*?\*\//g,
  /\/\*[\s\S]*?@param \{\*\} prisma[\s\S]*?\*\//g,
  /\/\/ REFATORAÇÃO: Prisma removido[\s\S]*?(?=\n)/g,
  /\/\/ Converter resultados para formato compatível com Prisma[\s\S]*?(?=\n)/g,
  /\/\*[\s\S]*?Use este módulo ao invés de Prisma[\s\S]*?\*\//g,
  /\/\*[\s\S]*?Registro do Prisma[\s\S]*?\*\//g
];

async function cleanFile(filePath) {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    let cleanedContent = content;
    let changesCount = 0;

    patternsToRemove.forEach(pattern => {
      const matches = cleanedContent.match(pattern);
      if (matches) {
        changesCount += matches.length;
        cleanedContent = cleanedContent.replace(pattern, '');
      }
    });

    // Limpar linhas vazias extras
    cleanedContent = cleanedContent.replace(/\n\s*\n\s*\n/g, '\n\n');

    if (changesCount > 0) {
      await fs.writeFile(filePath, cleanedContent, 'utf8');
      console.log(`✅ ${filePath} - ${changesCount} comentários removidos`);
      return changesCount;
    }

    return 0;
  } catch (error) {
    console.error(`❌ Erro ao processar ${filePath}:`, error.message);
    return 0;
  }
}

async function scanDirectory(dir) {
  let totalChanges = 0;
  const files = await fs.readdir(dir, { withFileTypes: true });

  for (const file of files) {
    const fullPath = path.join(dir, file.name);

    if (file.isDirectory() && !file.name.startsWith('.') && file.name !== 'node_modules') {
      totalChanges += await scanDirectory(fullPath);
    } else if (file.isFile() && file.name.endsWith('.js')) {
      totalChanges += await cleanFile(fullPath);
    }
  }

  return totalChanges;
}

async function main() {
  console.log('🧹 Limpando comentários de legado Prisma...\n');

  const srcDir = path.join(process.cwd(), 'src');
  const totalChanges = await scanDirectory(srcDir);

  console.log(`\n✨ Concluído! ${totalChanges} comentários removidos no total.`);
  console.log('📝 Legado documentado isolado em src/legacy/');
  console.log('🚀 Sistema pronto para próxima fase do refatoramento.');
}

main().catch(console.error);
