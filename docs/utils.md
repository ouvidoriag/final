# 📋 Utils - Documentação Técnica

**Status:** 🔄 MISTO - Utilitários e Legado Misturados  
**Versão:** Legacy + Novos  
**Prioridade:** Média  
**Arquitetura:** Necessita organização

---

## 🏗️ ESTRUTURA ATUAL

```
src/utils/
├── cache/                    # ✅ Novo - Cache strategies
├── cleaner/                  # 🔄 Legacy - Data cleaning
├── cora/                     # 🔄 Legacy - AI personality
├── filters/                  # ✅ Novo - Filter validation
├── formatting/               # 🔄 Misto - Formatação
├── pipelines/                 # ✅ Novo - MongoDB pipelines
├── cursorPagination.js       # 🔄 Legacy - Pagination
├── dbAggregations.js         # ✅ Novo - MongoDB aggregations
├── esicCategorizador.js       # 🔄 Legacy - ESIC categorization
├── geminiHelper.js           # ✅ Novo - AI integration
├── logger.js                 # ✅ Novo - Logging
├── nlpHelper.js              # 🔄 Legacy - NLP processing
└── queryOptimizer.js         # 🔄 Legacy - Query optimization
```

---

## 📄 ARQUIVOS POR CATEGORIA

### ✅ UTILITÁRIOS NOVOS (GOVERNADOS)

#### cache/ - Cache Strategies
**Status:** ✅ PADRÃO OURO IMPLEMENTADO  
**Responsabilidade:** Estratégias de cache unificadas

**Arquivos:**
- `smartCache.js` - Cache inteligente com múltiplos níveis
- `cacheBuilder.js` - Construtor de cache universal
- `dbCache.js` - Cache específico de banco
- `cacheManager.js` - Gerenciador central (em infraestrutura)

**Situação:** ✅ OK - Integrado ao CacheManager

---

#### filters/ - Filter Validation
**Status:** ✅ PADRÃO OURO IMPLEMENTADO  
**Responsabilidade:** Validação e sanitização de filtros

**Arquivos:**
- `validateFilters.js` - Validação robusta de filtros
- `normalizeFilters.js` - Normalização de dados
- `compositeFilters.js` - Filtros compostos
- `limitMultiSelect.js` - Limitação de seleções múltiplas

**Situação:** ✅ OK - Integrado ao sistema de validação

---

#### pipelines/ - MongoDB Pipelines
**Status:** ✅ PADRÃO OURO IMPLEMENTADO  
**Responsabilidade:** Pipelines de agregação otimizadas

**Arquivos:**
- `overview.js` - Pipeline de visão geral
- `assunto.js` - Pipeline de assuntos
- `categoria.js` - Pipeline de categorias
- `status.js` - Pipeline de status
- `tema.js` - Pipeline de temas
- `orgaoMes.js` - Pipeline de órgão/mês
- `bairro.js` - Pipeline de bairros

**Situação:** ✅ OK - Otimizados e reutilizáveis

---

#### dbAggregations.js
**Status:** ✅ PADRÃO OURO IMPLEMENTADO  
**Responsabilidade:** Execução de agregações MongoDB

**Funcionalidades:**
- Execute aggregation com cache inteligente
- Validação de filtros
- Otimização de performance

**Situação:** ✅ OK - Integrado ao sistema

---

#### geminiHelper.js
**Status:** ✅ PADRÃO OURO IMPLEMENTADO  
**Responsabilidade:** Integração com IA Gemini

**Funcionalidades:**
- Geração de respostas
- Configuração de contexto
- Rate limiting
- Error handling

**Situação:** ✅ OK - Integrado ao ChatService

---

#### logger.js
**Status:** ✅ PADRÃO OURO IMPLEMENTADO  
**Responsabilidade:** Logging estruturado

**Funcionalidades:**
- Logs com níveis
- Formatação estruturada
- Performance tracking

**Situação:** ✅ OK - Usado em todo o sistema

---

### 🔄 UTILITÁRIOS LEGADO (PRECISAM MIGRAÇÃO)

#### formatting/ - Formatação
**Status:** 🔄 MISTO - Alguns novos, maioria legado  
**Responsabilidade:** Formatação de dados

**Arquivos:**
- `responseHelper.js` - ✅ Integrado ao novo sistema
- `dataFormatter.js` - 🔄 Legacy - Duplicação de lógica
- `dateUtils.js` - 🔄 Legacy - Funções de data
- `districtMapper.js` - 🔄 Legacy - Mapeamento de distritos
- `normalizeLowercase.js` - 🔄 Legacy - Normalização

**Problemas:**
- Duplicação de funcionalidades
- Não usa sistema de erros unificado
- Validações inconsistentes

**Situação:** 🔄 REFACTORAR - Média Prioridade

---

#### cursorPagination.js
**Status:** 🔄 LEGADO - Performance baixa  
**Responsabilidade:** Paginação com cursor

**Problemas:**
- Implementação complexa
- Performance inferior a offset/limit
- Não integrado ao novo sistema

**Situação:** 🔄 DEPRECAR - Baixa Prioridade

---

#### queryOptimizer.js
**Status:** 🔄 LEGADO - Lógica duplicada  
**Responsabilidade:** Otimização de queries

**Problemas:**
- Lógica duplicada com dbAggregations
- Não usa sistema de cache unificado
- Comentários de legado Prisma

**Situação:** 🔄 DEPRECAR - Baixa Prioridade

---

#### nlpHelper.js
**Status:** 🔄 LEGADO - NÃO USADO ATIVAMENTE  
**Responsabilidade:** Processamento NLP

**Problemas:**
- Grande arquivo (24KB) sem uso
- Complexidade desnecessária
- Dependências externas

**Situação:** 🔄 REMOVER - Baixa Prioridade

---

#### cleaner/ - Data Cleaning
**Status:** 🔄 LEGADO - Scripts pontuais  
**Responsabilidade:** Limpeza de dados

**Arquivos:**
- `cleaner.js` - Script de limpeza geral

**Situação:** 🔄 MANTER - Scripts úteis

---

#### cora/ - AI Personality
**Status:** 🔄 LEGADO - Específico do chat  
**Responsabilidade:** Personalidade da IA

**Arquivos:**
- `coraPersonality.js` - Definição de personalidade
- `coraMemory.js` - Memória da IA
- `coraCache.js` - Cache da IA
- `coraInsights.js` - Insights da IA
- `coraSuggestions.js` - Sugestões da IA

**Situação:** 🔄 MIGRAR PARA ChatService - Média Prioridade

---

## 🔍 ANÁLISE DE PROBLEMAS

### 1. **Duplicação de Funcionalidades**
- Formatação de datas em múltiplos arquivos
- Validações inconsistentes
- Cache strategies duplicadas

### 2. **Código Legado**
- Comentários de Prisma não removidos
- Funções não utilizadas
- Complexidade desnecessária

### 3. **Performance**
- Queries não otimizadas
- Cache inconsistente
- Algoritmos ineficientes

---

## 🎯 PLANO DE REFACTORAÇÃO

### Fase 1: Consolidar Formatação
```javascript
// src/shared/utils/formatting/
export class DataFormatter {
  static formatDate(date, format = 'iso') {
    // Lógica unificada de formatação de data
  }
  
  static formatNumber(number, decimals = 2) {
    // Lógica unificada de formatação de número
  }
  
  static formatCurrency(value) {
    // Lógica unificada de formatação de moeda
  }
}
```

### Fase 2: Mover Lógica de Negócio
- Mover `esicCategorizador.js` para `EsicService`
- Mover `cora/*` para `ChatService`
- Mover `cleaner/*` para scripts de manutenção

### Fase 3: Remover Código Morto
- Remover `nlpHelper.js` (não usado)
- Remover `cursorPagination.js` (performance baixa)
- Remover `queryOptimizer.js` (duplicado)

---

## 📊 MÉTRICAS ATUAIS

### Qualidade
- **Code duplication:** Alta (formatação)
- **Complexity:** Média
- **Test coverage:** Baixo
- **Documentation:** Incompleta

### Performance
- **Cache hit rate:** Inconsistente
- **Query time:** Variável
- **Memory usage:** Médio

---

## 🚀 OPORTUNIDADES DE MELHORIA

### 1. **Consolidação Imediata**
- Unificar formatação de dados
- Remover código duplicado
- Mover para shared/utils/

### 2. **Performance**
- Otimizar queries legadas
- Implementar cache unificado
- Remover algoritmos ineficientes

### 3. **Manutenibilidade**
- Documentar utilitários
- Implementar testes
- Simplificar código complexo

---

## 🔧 DEPENDÊNCIAS

### Para Remover
- `nlpHelper.js` - Não utilizado
- `cursorPagination.js` - Performance baixa
- `queryOptimizer.js` - Duplicado

### Para Migrar
- `esicCategorizador.js` → `EsicService`
- `cora/*` → `ChatService`
- `cleaner/*` → Scripts de manutenção

### Para Consolidar
- `formatting/*` → `DataFormatter`
- `responseHelper.js` → Integrado ao novo sistema

---

## ⚠️ RISCOS E MITIGAÇÃO

### Baixos
- **Code duplication:** Manutenibilidade afetada
- **Performance:** Queries lentas
- **Testing:** Difícil de testar

---

## 📋 ROADMAP DE MIGRAÇÃO

### Sprint 1 (Consolidação)
- [ ] Criar DataFormatter unificado
- [ ] Mover lógica de negócio
- [ ] Remover código duplicado

### Sprint 2 (Performance)
- [ ] Otimizar queries legadas
- [ ] Implementar cache unificado
- [ ] Remover código morto

### Sprint 3 (Qualidade)
- [ ] Documentar utilitários
- [ ] Implementar testes
- [ ] Simplificar código

---

## 🎯 BENEFÍCIOS ESPERADOS

### Imediatos
- **Maintainability:** Código consolidado
- **Performance:** Queries otimizadas
- **Clarity:** Documentação completa

### Longo Prazo
- **Scalability:** Base sólida
- **Testing:** Cobertura adequada
- **Innovation:** Facilidade de extensão

---

## 📚 REFERÊNCIAS

### Padrão a Seguir
- Sistema de erros: `/src/shared/errors/AppError.js`
- Validações: `/src/shared/utils/validation.js`
- Cache: `/src/infrastructure/cache/CacheManager.js`

---

**Conclusão:** Utils tem funcionalidades valiosas misturadas com código legado. Requer organização e refatoração para seguir a governança técnica estabelecida.

**Prioridade:** Média - Impacto em todo o sistema
