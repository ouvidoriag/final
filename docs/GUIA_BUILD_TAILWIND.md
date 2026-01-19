# 🔧 GUIA RÁPIDO: Build do Tailwind CSS

## ✅ Comando Oficial (SEMPRE USE ESTE)

```bash
npx tailwindcss -i ./public/styles/tailwind.css -o ./public/styles/tailwind.min.css --minify
```

## 📋 Pré-requisitos

- ✅ Node.js >= 18
- ✅ Tailwind CSS v3 instalado (`tailwindcss@3`)
- ✅ PostCSS e Autoprefixer instalados

## 🔍 Validação Pós-Build

Execute após compilar o CSS:

```bash
# 1. Verificar tamanho (esperado: ~43 KB)
ls -lh ./public/styles/tailwind.min.css

# 2. Contar media queries (esperado: 3)
grep -c "@media" ./public/styles/tailwind.min.css

# 3. Verificar breakpoints
grep -o "min-width:[0-9]*px" ./public/styles/tailwind.min.css | sort -u
# Esperado: 768px, 1024px, 1280px
```

## ⚠️ Avisos Importantes

### 🔴 NÃO use Tailwind v4
O projeto está configurado com **Tailwind CSS v3** porque a versão 4 (alpha/beta) não compila corretamente as classes responsivas.

### 🔴 Se `npm run build:css` falhar
Use o comando direto do CLI:
```bash
npx tailwindcss -i ./public/styles/tailwind.css -o ./public/styles/tailwind.min.css --minify
```

### 🔴 Arquivo menor que 30 KB = Problema
Se o CSS compilado tiver menos de 30 KB, significa que as media queries não foram geradas. Execute novamente.

## 📦 Dependências Corretas

```json
{
  "devDependencies": {
    "tailwindcss": "^3.4.19",
    "postcss": "^8.5.6",
    "autoprefixer": "^10.4.22",
    "postcss-cli": "^11.0.1",
    "cssnano": "^7.1.2"
  }
}
```

## 🚀 Workflow Completo

1. **Fazer alterações no HTML/JS** (adicionar classes Tailwind)
2. **Recompilar o CSS:**
   ```bash
   npx tailwindcss -i ./public/styles/tailwind.css -o ./public/styles/tailwind.min.css --minify
   ```
3. **Validar o output** (verificar tamanho e media queries)
4. **Deploy para produção**
5. **Limpar cache do navegador** (Ctrl+Shift+R)

## 🐛 Troubleshooting

### Build demora muito ou falha

**Solução:** Verificar se o `content` no `tailwind.config.js` está correto:

```javascript
module.exports = {
  content: [
    "./public/**/*.html",
    "./public/**/*.js",
    "./public/scripts/**/*.{js,ts}",
  ],
  // ...
}
```

### CSS gerado não tem classes responsivas

**Causas:**
1. Usando Tailwind v4 por engano → Downgrade para v3
2. `tailwind.config.js` com `export default` → Trocar para `module.exports`
3. Campo `content` não aponta para os arquivos corretos

**Solução:** Ver `RELATORIO_SOLUCAO_CSS.md`

## 📚 Documentação Relacionada

- `RELATORIO_CSS_PROBLEMA.md` - Diagnóstico original do problema
- `RELATORIO_SOLUCAO_CSS.md` - Solução completa aplicada
- `tailwind.config.js` - Configuração do Tailwind
- `public/styles/tailwind.css` - Arquivo fonte (não minificado)
- `public/styles/tailwind.min.css` - Arquivo final compilado (usar em produção)

---

**Última atualização:** 19/01/2026  
**Por:** CÉREBRO X-3
