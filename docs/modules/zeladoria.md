# 📋 Módulo Zeladoria - Documentação Técnica

**Status:** 🔄 REFACTORAR - Padrão Antigo Detectado  
**Versão:** Legacy  
**Prioridade:** Média  
**Arquitetura:** Necessita migração para DDD

---

## 🏗️ ESTRUTURA ATUAL (LEGADO)

```
src/api/controllers/zeladoriaController.js    # Controller monolítico
src/models/Zeladoria.model.js                # Model Mongoose
```

**Estrutura Desejada (Padrão Chat):**
```
src/modules/zeladoria/
├── controllers/ZeladoriaController.js
├── services/ZeladoriaService.js
├── repositories/ZeladoriaRepository.js
└── routes/ZeladoriaRoutes.js
```

---

## 📄 ARQUIVOS ATUAIS

### controllers/zeladoriaController.js

**Camada:** HTTP Controller (Monolítico)  
**Responsabilidade Única:** Gerenciar dados de zeladoria (VIOLAÇÃO: contém lógica de negócio e agregações)

**Fluxo de Dados:**
```
Request HTTP → Cache Check → MongoDB Aggregation → Response JSON
```

**Dependências Internas:**
- `withCache` de `/src/utils/formatting/responseHelper.js`
- `Zeladoria` model de `/src/models/Zeladoria.model.js`

**Dependências Externas:**
- MongoDB/Mongoose
- Express.js (req, res)

**Decisões Técnicas (PROBLEMAS):**
- **Agregações no controller:** Lógica de analytics misturada com HTTP
- **Cache manual:** Implementação com withCache (legado)
- **Validação fraca:** Validação básica de parâmetros
- **Tratamento de erros:** Manual e inconsistente
- **Múltiplas responsabilidades:** Summary, countBy, filters no mesmo controller

**Pontos de Atenção:**
- **Performance:** Agregações pesadas sem otimização
- **Cache strategy:** Manual e inconsistente
- **Maintainability:** Controller com 700+ linhas
- **Testing:** Difícil de testar agregações

**Regras que SÃO violadas:**
- ❌ Contém lógica de negócio (agregações, analytics)
- ❌ Contém lógica de cache
- ❌ Não usa sistema de erros unificado
- ❌ Não usa validações compartilhadas
- ❌ Não usa catchAsync
- ❌ Múltiplas responsabilidades no mesmo arquivo

**Situação:** 🔄 REFACTORAR - Média Prioridade

---

## 🔍 ANÁLISE DE PROBLEMAS

### 1. **Arquitetural**
- **Monolítico:** Controller com múltiplas responsabilidades
- **Acoplamento alto:** Direto no MongoDB com agregações
- **Sem separação:** Analytics misturado com HTTP

### 2. **Performance**
- **Agregações pesadas:** Sem otimização
- **Cache inconsistente:** Manual e sem estratégia
- **Queries complexas:** Sem índices garantidos

### 3. **Manutenibilidade**
- **Code duplication:** Lógica de agregação repetida
- **Error handling:** Inconsistente
- **Testing:** Difícil de isolar agregações

---

## 🎯 PLANO DE REFACTORAÇÃO

### Fase 1: Extrair Repository
```javascript
// src/modules/zeladoria/repositories/ZeladoriaRepository.js
export class ZeladoriaRepository {
  async countDocuments(filter = {}) {
    return Zeladoria.countDocuments(filter);
  }
  
  async aggregateByStatus() {
    return Zeladoria.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
  }
  
  async aggregateByCategoria() {
    return Zeladoria.aggregate([
      { $group: { _id: '$categoria', count: { $sum: 1 } } }
    ]);
  }
  
  async aggregateByDepartamento() {
    return Zeladoria.aggregate([
      { $group: { _id: '$departamento', count: { $sum: 1 } } }
    ]);
  }
  
  async countByField(field, filter = {}) {
    const pipeline = [
      { $match: filter },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ];
    
    return Zeladoria.aggregate(pipeline);
  }
  
  async findWithFilters(filters, pagination) {
    const { page, pageSize, skip } = pagination;
    
    const [results, total] = await Promise.all([
      Zeladoria.find(filters)
        .sort({ dataSolicitacao: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      Zeladoria.countDocuments(filters)
    ]);
    
    return { results, total };
  }
}
```

### Fase 2: Criar Service
```javascript
// src/modules/zeladoria/services/ZeladoriaService.js
export class ZeladoriaService {
  constructor() {
    this.repository = new ZeladoriaRepository();
  }
  
  async getSummary() {
    const cacheKey = 'zeladoria:summary:v3';
    
    // Usar CacheManager unificado
    let summary = await cacheManager.get(cacheKey);
    if (summary) {
      return summary;
    }
    
    const [total, statusCount, categoriaCount, departamentoCount] = await Promise.all([
      this.repository.countDocuments(),
      this.repository.aggregateByStatus(),
      this.repository.aggregateByCategoria(),
      this.repository.aggregateByDepartamento()
    ]);
    
    summary = {
      total,
      porStatus: this.formatAggregation(statusCount),
      porCategoria: this.formatAggregation(categoriaCount),
      porDepartamento: this.formatAggregation(departamentoCount)
    };
    
    // Cache por 1 hora
    await cacheManager.set(cacheKey, summary, 3600);
    
    return summary;
  }
  
  async countBy(field, filters = {}) {
    // Validação usando utilitários compartilhados
    validateRequiredString(field, 'Campo');
    
    const cacheKey = `zeladoria:countBy:${field}:${JSON.stringify(filters)}:v3`;
    
    let result = await cacheManager.get(cacheKey);
    if (result) {
      return result;
    }
    
    result = await this.repository.countByField(field, filters);
    
    // Cache por 30 minutos
    await cacheManager.set(cacheKey, result, 1800);
    
    return result;
  }
  
  async getZeladorias(filters, pagination, user) {
    // Validação de filtros
    const validatedFilters = this.validateFilters(filters);
    
    // Verificar permissões se necessário
    this.checkPermissions(validatedFilters, user);
    
    return this.repository.findWithFilters(validatedFilters, pagination);
  }
  
  formatAggregation(aggregation) {
    return aggregation.map(item => ({
      key: item._id || 'Não informado',
      count: item.count
    }));
  }
  
  validateFilters(filters) {
    // Validação robusta usando utilitários compartilhados
    const allowedFields = ['status', 'categoria', 'departamento', 'tipoServico'];
    return validateFilters(filters, allowedFields);
  }
  
  checkPermissions(filters, user) {
    // Lógica de permissões baseada no usuário
    if (filters.departamento && user.role !== 'admin') {
      throw new ForbiddenError('Acesso negado para este departamento');
    }
  }
}
```

### Fase 3: Refatorar Controller
```javascript
// src/modules/zeladoria/controllers/ZeladoriaController.js
export const summary = catchAsync(async (req, res) => {
  const summary = await zeladoriaService.getSummary();
  
  res.json({
    success: true,
    data: summary
  });
});

export const countBy = catchAsync(async (req, res) => {
  const { field } = req.query;
  const filters = zeladoriaService.validateFilters(req.query);
  
  validateRequiredString(field, 'Campo');
  
  const result = await zeladoriaService.countBy(field, filters);
  
  res.json({
    success: true,
    data: result
  });
});

export const getZeladorias = catchAsync(async (req, res) => {
  const filters = zeladoriaService.validateFilters(req.query);
  const pagination = validatePagination(req.query.page, req.query.pageSize);
  
  const result = await zeladoriaService.getZeladorias(filters, pagination, req.user);
  
  res.json({
    success: true,
    data: result
  });
});
```

---

## 📊 MÉTRICAS ATUAIS

### Performance
- **Aggregation time:** 2-8 segundos (sem cache)
- **Cache hit rate:** Manual e inconsistente
- **Memory usage:** Alto (agregações pesadas)

### Qualidade
- **Cyclomatic complexity:** Alta
- **Code duplication:** Média
- **Test coverage:** 0% (difícil de testar)

---

## 🚀 OPORTUNIDADES DE MELHORIA

### 1. **Performance Imediata**
- Implementar CacheManager unificado
- Otimizar agregações com índices
- Paginação otimizada
- Async operations

### 2. **Qualidade de Código**
- Separar responsabilidades
- Mover analytics para service
- Usar sistema de erros unificado
- Implementar validações compartilhadas

### 3. **Analytics**
- KPIs específicos de zeladoria
- Dashboards em tempo real
- Tendências e previsões
- SLA tracking

---

## 🔧 DEPENDÊNCIAS NECESSÁRIAS

### Para Refatoração
- `catchAsync` de `/src/shared/middleware/errorHandler.js`
- `AppError` hierarchy de `/src/shared/errors/AppError.js`
- Validações de `/src/shared/utils/validation.js`
- `CacheManager` de `/src/infrastructure/cache/CacheManager.js`

### Índices MongoDB Necessários
```javascript
{ dataSolicitacao: -1, status: 1 }        // Dashboard queries
{ categoria: 1, status: 1, dataSolicitacao: -1 } // Filtros comuns
{ numeroChamado: 1 }                        // Busca por chamado
{ tipoServico: 1, situacao: 1 }             // Status por tipo
{ departamento: 1, dataSolicitacao: -1 }     // Departamento queries
```

---

## ⚠️ RISCOS E MITIGAÇÃO

### Médios
- **Performance degradation:** Agregações pesadas
- **Cache inconsistency:** Cache manual
- **Maintenance difficulty:** Código monolítico
- **Testing complexity:** Lógica misturada

---

## 📋 ROADMAP DE MIGRAÇÃO

### Sprint 1 (Performance)
- [ ] Criar ZeladoriaRepository
- [ ] Mover agregações para service
- [ ] Implementar CacheManager
- [ ] Otimizar queries com índices

### Sprint 2 (Qualidade)
- [ ] Separar responsabilidades
- [ ] Implementar validações robustas
- [ ] Adicionar KPIs específicos
- [ ] Criar testes unitários

### Sprint 3 (Analytics)
- [ ] Implementar dashboards
- [ ] SLA tracking
- [ ] Tendências e previsões
- [ ] Relatórios automáticos

---

## 🎯 BENEFÍCIOS ESPERADOS

### Imediatos
- **Performance:** 5x mais rápido com cache
- **Maintainability:** Código separado e testável
- **Analytics:** KPIs específicos implementados

### Longo Prazo
- **Scalability:** Arquitetura preparada
- **Business Intelligence:** Dados para decisões
- **Automation:** Relatórios automáticos

---

## 📚 REFERÊNCIAS

### Padrão a Seguir
- Estrutura do módulo Chat: `/docs/modules/chat.md`
- Template oficial: `/docs/patterns/module-template.md`
- Sistema de erros: `/src/shared/errors/AppError.js`

### Analytics Best Practices
- MongoDB Aggregation Optimization
- Cache Strategies for Analytics
- KPI Definition and Tracking
- Dashboard Design Patterns

---

**Conclusão:** Módulo Zeladoria tem valor de negócio significativo mas está em arquitetura legada. Requer refatoração para performance e analytics avançados seguindo o padrão do módulo Chat.

**Prioridade:** Média - Impacto operacional significativo
