# 🚫 REGRAS DE CONTRIBUIÇÃO - REFACTOR EM ANDAMENTO

## 📋 STATUS ATUAL
- **Fase:** 0 - Congelamento Controlado
- **Branch Principal:** `refactor/base`
- **Status:** 🚨 CONGELADO PARA NOVAS FEATURES

## 🚨 REGRAS OBRIGATÓRIAS (TEMPORÁRIO)

### ❌ PROIBIDO
- [ ] **NOVAS FEATURES** - Proibido até final da Fase 5
- [ ] **NOVOS PADRÕES** - Sem criar novos padrões sem aprovação
- [ ] **LÓGICA FORA PADRÃO** - Toda nova lógica deve seguir estrutura definida
- [ ] **MUDANÇAS EM LEGADO** - Não modificar arquivos em `/legacy`

### ✅ OBRIGATÓRIO
- [ ] **CORREÇÕES CRÍTICAS** - Apenas bugs críticos em produção
- [ ] **SEGUIR PADRÕES** - Usar ESLint/Prettier configurados
- [ ] **TESTES** - Adicionar testes para correções
- [ ] **DOCUMENTAÇÃO** - Documentar mudanças

## 🏗️ ESTRUTURA ATUAL

```
src/
├── legacy/                    # 🚨 LEGADO - NÃO MODIFICAR
│   ├── prisma/               # Será removido na Fase 4
│   └── repositories/         # Legado SQL
├── shared/                   # ✅ UTILITÁRIOS COMPARTILHADOS
│   ├── errors/              # Sistema de erros unificado
│   ├── middleware/          # Middlewares globais
│   └── utils/               # Funções puras
├── modules/                  # ✅ MÓDULOS DE NEGÓCIO (DDD)
│   ├── chat/                # Exemplo de estrutura
│   ├── records/             # Módulo principal
│   └── [outros]             # Demais módulos
└── infrastructure/           # ✅ INFRAESTRUTURA
    ├── cache/               # CacheManager unificado
    ├── database/            # Configuração MongoDB
    └── external-apis/       # APIs externas
```

## 📝 PROCESSO DE CONTRIBUIÇÃO

### 1. Para Correções Críticas
```bash
# Criar branch a partir de refactor/base
git checkout -b fix/nome-da-correcao refactor/base

# Fazer correção seguindo padrões
# Adicionar testes
# Documentar mudança

# Abrir PR para refactor/base
```

### 2. Para Novo Código (Apenas após Fase 5)
```bash
# Seguir estrutura DDD
# Criar módulo em /modules/
# Implementar service/repository/controller
# Adicionar testes
# Documentar
```

## 🔧 FERRAMENTAS E QUALIDADE

### Setup Obrigatório
```bash
# Instalar dependências de desenvolvimento
npm install --save-dev eslint prettier jest

# Verificar código antes de commit
npm run lint
npm run format
npm run test
```

### Pre-commit Hooks (Recomendado)
```bash
# Instalar husky para validação automática
npm install --save-dev husky lint-staged

# Configurar em package.json
"husky": {
  "hooks": {
    "pre-commit": "lint-staged"
  }
},
"lint-staged": {
  "*.js": ["eslint --fix", "prettier --write"]
}
```

## 📊 MÉTRICAS DE QUALIDADE

### Durante Refactor
- **Cobertura de Testes:** Mínimo 60%
- **Complexidade:** Reduzir 20% por fase
- **Performance:** API < 600ms
- **Zero Regressões:** Obrigatório

### KPIs de Sucesso
- [ ] Tempo resposta API < 600ms
- [ ] Cobertura testes > 60%
- [ ] Zero código legado ativo
- [ ] Produtividade time +50%

## 🚀 ROADMAP DE REFACTOR

### Fase 0 ✅ (Congelamento)
- [x] Branch refactor/base
- [x] Setup qualidade (ESLint/Prettier)
- [ ] Proteger branch principal
- [ ] Comunicar regras ao time

### Fase 1 🔄 (Legado Prisma)
- [ ] Mover 305 menções Prisma para /legacy
- [ ] Documentar dependências ativas
- [ ] Isolar código não migrado

### Fase 2 ⏳ (Erros Unificados)
- [ ] Implementar AppError + middleware
- [ ] Substituir 160 res.status
- [ ] Reduzir complexidade controllers

### Fase 3 ⏳ (Módulos DDD)
- [ ] Migrar chatController.js (78KB)
- [ ] Migrar aggregateController.js (39KB)
- [ ] Criar estrutura service/repository

### Fase 4 ⏳ (Cache Unificado)
- [ ] Implementar CacheManager
- [ ] Unificar 14 sistemas de cache
- [ ] Otimizar performance

### Fase 5 ⏳ (Testes Inteligentes)
- [ ] Testes services críticos (80%+)
- [ ] Mock MongoDB configurado
- [ ] Pipeline CI/CD com testes

## 📞 SUPORTE

### Dúvidas sobre Refactor
- **Canal:** #refactor-ouvidoria
- **Documentação:** PLANO_EXECUCAO_REAL.md
- **Status:** Atualizado diariamente

### Emergências
- **Produção:** Comunicar imediatamente
- **Bloqueios:** Abrir issue com tag [URGENT]
- **Regressões:** Rollback automático ativado

---

**Lembre-se:** Estamos reconstruindo enquanto o avião voa. Cada mudança deve ser segura, testada e documentada.

**Data atualização:** 26/01/2026  
**Responsável:** Time de Arquitetura  
**Próxima revisão:** Diária às 10h
