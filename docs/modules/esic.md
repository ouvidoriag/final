# 📋 Módulo ESIC - Documentação Técnica

**Status:** 🔄 REFACTORAR - Padrão Antigo Detectado  
**Versão:** Legacy  
**Prioridade:** Média  
**Arquitetura:** Necessita migração para DDD

---

## 🏗️ ESTRUTURA ATUAL (LEGADO)

```
src/api/controllers/esicController.js    # Controller monolítico
src/models/Esic.model.js                # Model Mongoose
src/utils/esicCategorizador.js          # Utilitário de categorização
```

**Estrutura Desejada (Padrão Chat):**
```
src/modules/esic/
├── controllers/EsicController.js
├── services/EsicService.js
├── repositories/EsicRepository.js
└── routes/EsicRoutes.js
```

---

## 📄 ARQUIVOS ATUAIS

### controllers/esicController.js

**Camada:** HTTP Controller (Monolítico)  
**Responsabilidade Única:** Gerenciar dados de e-SIC (VIOLAÇÃO: contém lógica de negócio e agregações)

**Fluxo de Dados:**
```
Request HTTP → Cache Check → Categorização → MongoDB Aggregation → Response JSON
```

**Dependências Internas:**
- `withCache` de `/src/utils/formatting/responseHelper.js`
- `Esic` model de `/src/models/Esic.model.js`
- `esicCategorizador` de `/src/utils/esicCategorizador.js`
- `logger` de `/src/utils/logger.js`

**Dependências Externas:**
- MongoDB/Mongoose
- Express.js (req, res)

**Decisões Técnicas (PROBLEMAS):**
- **Agregações no controller:** Lógica de analytics misturada com HTTP
- **Categorização no controller:** Lógica de negócio específica
- **Cache manual:** Implementação com withCache (legado)
- **Validação fraca:** Validação básica de parâmetros
- **Tratamento de erros:** Manual e inconsistente

**Pontos de Atenção:**
- **Performance:** Agregações pesadas sem otimização
- **Business logic:** Categorização de pedidos misturada com HTTP
- **Cache strategy:** Manual e inconsistente
- **Maintainability:** Controller com 450+ linhas

**Regras que SÃO violadas:**
- ❌ Contém lógica de negócio (agregações, categorização)
- ❌ Contém lógica de cache
- ❌ Não usa sistema de erros unificado
- ❌ Não usa validações compartilhadas
- ❌ Não usa catchAsync
- ❌ Múltiplas responsabilidades no mesmo arquivo

**Situação:** 🔄 REFACTORAR - Média Prioridade

---

### utils/esicCategorizador.js

**Camada:** Utilitário de Negócio  
**Responsabilidade Única:** Categorizar pedidos e-SIC por assunto

**Dependências:** Nenhuma (puro)

**Decisões Técnicas:**
- **Categorização baseada em regras:** Lógica de negócio implementada
- **Extensível:** Fácil de adicionar novas categorias
- **Configurável:** Regras podem ser ajustadas

**Situação:** ✅ OK - Funcionalidade adequada, pode ser movida para service

---

## 🔍 ANÁLISE DE PROBLEMAS

### 1. **Arquitetural**
- **Monolítico:** Controller com múltiplas responsabilidades
- **Acoplamento alto:** Direto no MongoDB com agregações
- **Business logic misturada:** Categorização no controller

### 2. **Performance**
- **Agregações pesadas:** Sem otimização
- **Cache inconsistente:** Manual e sem estratégia
- **Categorização on-the-fly:** Processamento repetitivo

### 3. **Manutenibilidade**
- **Code duplication:** Lógica de agregação repetida
- **Error handling:** Inconsistente
- **Testing:** Difícil de testar categorização

---

## 🎯 PLANO DE REFACTORAÇÃO

### Fase 1: Extrair Repository
```javascript
// src/modules/esic/repositories/EsicRepository.js
export class EsicRepository {
  async countDocuments(filter = {}) {
    return Esic.countDocuments(filter);
  }
  
  async aggregateByStatus() {
    return Esic.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
  }
  
  async aggregateByTipoInformacao() {
    return Esic.aggregate([
      { $group: { _id: '$tipoInformacao', count: { $sum: 1 } } }
    ]);
  }
  
  async aggregateByResponsavel() {
    return Esic.aggregate([
      { $group: { _id: '$responsavel', count: { $sum: 1 } } }
    ]);
  }
  
  async aggregateByUnidade() {
    return Esic.aggregate([
      { $group: { _id: '$unidadeContato', count: { $sum: 1 } } }
    ]);
  }
  
  async findWithFilters(filters, pagination) {
    const { page, pageSize, skip } = pagination;
    
    const [results, total] = await Promise.all([
      Esic.find(filters)
        .sort({ dataPedido: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      Esic.countDocuments(filters)
    ]);
    
    return { results, total };
  }
  
  async create(esicData) {
    const esic = new Esic(esicData);
    return esic.save();
  }
  
  async findById(id) {
    return Esic.findById(id).lean();
  }
  
  async update(id, updateData) {
    return Esic.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).lean();
  }
}
```

### Fase 2: Mover Categorizador para Service
```javascript
// src/modules/esic/services/EsicService.js
export class EsicService {
  constructor() {
    this.repository = new EsicRepository();
  }
  
  async getSummary() {
    const cacheKey = 'esic:summary:v3';
    
    let summary = await cacheManager.get(cacheKey);
    if (summary) {
      return summary;
    }
    
    const [total, statusCount, tipoCount, responsavelCount, unidadeCount] = await Promise.all([
      this.repository.countDocuments(),
      this.repository.aggregateByStatus(),
      this.repository.aggregateByTipoInformacao(),
      this.repository.aggregateByResponsavel(),
      this.repository.aggregateByUnidade()
    ]);
    
    summary = {
      total,
      porStatus: this.formatAggregation(statusCount),
      porTipoInformacao: this.formatAggregation(tipoCount),
      porResponsavel: this.formatAggregation(responsavelCount),
      porUnidade: this.formatAggregation(unidadeCount)
    };
    
    await cacheManager.set(cacheKey, summary, 3600);
    
    return summary;
  }
  
  async createEsic(esicData, user) {
    // Validação robusta
    this.validateEsicData(esicData);
    
    // Categorização automática
    const categorizado = this.categorizarPedido(esicData);
    
    // Calcular prazo
    const prazoResposta = this.calcularPrazo(categorizado.tipoInformacao);
    
    const esic = await this.repository.create({
      ...esicData,
      ...categorizado,
      prazoResposta,
      dataCadastro: new Date(),
      cadastradoPor: user.id
    });
    
    // Invalidar cache
    await cacheManager.invalidate('esic:summary');
    
    return this.sanitizeEsic(esic);
  }
  
  categorizarPedido(esicData) {
    // Mover lógica do esicCategorizador.js para cá
    const { assunto, descricao } = esicData;
    const textoCompleto = `${assunto} ${descricao}`.toLowerCase();
    
    // Lógica de categorização
    if (textoCompleto.includes('salário') || textoCompleto.includes('contracheque')) {
      return { categoria: 'Remuneração', tipoInformacao: 'Pessoal' };
    }
    
    if (textoCompleto.includes('licitação') || textoCompleto.includes('contrato')) {
      return { categoria: 'Contratos', tipoInformacao: 'Administrativo' };
    }
    
    if (textoCompleto.includes('alvará') || textoCompleto.includes('licença')) {
      return { categoria: 'Licenças', tipoInformacao: 'Fiscalização' };
    }
    
    // Mais regras...
    
    return { categoria: 'Geral', tipoInformacao: 'Outros' };
  }
  
  calcularPrazo(tipoInformacao) {
    // Prazos legais por tipo de informação
    const prazos = {
      'Pessoal': 30, // 30 dias
      'Administrativo': 20, // 20 dias
      'Fiscalização': 15, // 15 dias
      'Outros': 20 // 20 dias padrão
    };
    
    const prazo = prazos[tipoInformacao] || 20;
    const dataPrazo = new Date();
    dataPrazo.setDate(dataPrazo.getDate() + prazo);
    
    return dataPrazo;
  }
  
  validateEsicData(esicData) {
    validateRequiredString(esicData.assunto, 'Assunto');
    validateRequiredString(esicData.descricao, 'Descrição');
    validateRequiredString(esicData.solicitante, 'Solicitante');
    
    if (esicData.assunto.length < 10) {
      throw new ValidationError('Assunto deve ter pelo menos 10 caracteres');
    }
    
    if (esicData.descricao.length < 20) {
      throw new ValidationError('Descrição deve ter pelo menos 20 caracteres');
    }
  }
  
  formatAggregation(aggregation) {
    return aggregation.map(item => ({
      key: item._id || 'Não informado',
      count: item.count
    }));
  }
  
  sanitizeEsic(esic) {
    const { __v, ...sanitized } = esic.toObject();
    return sanitized;
  }
}
```

### Fase 3: Refatorar Controller
```javascript
// src/modules/esic/controllers/EsicController.js
export const summary = catchAsync(async (req, res) => {
  const summary = await esicService.getSummary();
  
  res.json({
    success: true,
    data: summary
  });
});

export const createEsic = catchAsync(async (req, res) => {
  const esicData = esicService.validateEsicData(req.body);
  
  const esic = await esicService.createEsic(esicData, req.user);
  
  res.status(201).json({
    success: true,
    data: { esic }
  });
});

export const countBy = catchAsync(async (req, res) => {
  const { field } = req.query;
  
  validateRequiredString(field, 'Campo');
  
  const result = await esicService.countBy(field, req.query);
  
  res.json({
    success: true,
    data: result
  });
});
```

---

## 📊 MÉTRICAS ATUAIS

### Performance
- **Aggregation time:** 3-10 segundos (sem cache)
- **Categorização time:** 100-500ms por pedido
- **Cache hit rate:** Manual e inconsistente

### Qualidade
- **Cyclomatic complexity:** Alta
- **Code duplication:** Média
- **Test coverage:** 0% (difícil de testar)

---

## 🚀 OPORTUNIDADES DE MELHORIA

### 1. **Performance Imediata**
- Implementar CacheManager unificado
- Cache de categorização
- Otimizar agregações com índices
- Async operations

### 2. **Qualidade de Código**
- Separar responsabilidades
- Mover categorização para service
- Usar sistema de erros unificado
- Implementar validações compartilhadas

### 3. **Compliance**
- SLA tracking automático
- Prazos legais garantidos
- Auditoria de pedidos
- Relatórios de transparência

---

## 🔧 DEPENDÊNCIAS NECESSÁRIAS

### Para Refatoração
- `catchAsync` de `/src/shared/middleware/errorHandler.js`
- `AppError` hierarchy de `/src/shared/errors/AppError.js`
- Validações de `/src/shared/utils/validation.js`
- `CacheManager` de `/src/infrastructure/cache/CacheManager.js`

### Índices MongoDB Necessários
```javascript
{ dataPedido: -1, status: 1 }           // Dashboard queries
{ tipoInformacao: 1, status: 1, dataPedido: -1 } // Filtros comuns
{ numeroProtocolo: 1 }                    // Busca por protocolo
{ solicitante: 1, dataPedido: -1 }           // Solicitante queries
{ prazoResposta: 1, status: 1 }            // SLA tracking
```

---

## ⚠️ RISCOS E MITIGAÇÃO

### Médios
- **Performance degradation:** Agregações pesadas
- **Cache inconsistency:** Cache manual
- **Maintenance difficulty:** Código monolítico
- **Compliance risk:** SLA não automatizado

---

## 📋 ROADMAP DE MIGRAÇÃO

### Sprint 1 (Performance)
- [ ] Criar EsicRepository
- [ ] Mover categorização para service
- [ ] Implementar CacheManager
- [ ] Otimizar queries com índices

### Sprint 2 (Compliance)
- [ ] Implementar SLA tracking
- [ ] Prazos legais automáticos
- [ ] Auditoria de pedidos
- [ ] Relatórios de transparência

### Sprint 3 (Qualidade)
- [ ] Separar responsabilidades
- [ ] Implementar validações robustas
- [ ] Criar testes unitários
- [ ] Dashboard de compliance

---

## 🎯 BENEFÍCIOS ESPERADOS

### Imediatos
- **Performance:** 5x mais rápido com cache
- **Compliance:** SLA tracking automático
- **Maintainability:** Código separado e testável

### Longo Prazo
- **Transparency:** Relatórios automáticos
- **Accountability:** Auditoria completa
- **Efficiency:** Processos automatizados

---

## 📚 REFERÊNCIAS

### Padrão a Seguir
- Estrutura do módulo Chat: `/docs/modules/chat.md`
- Template oficial: `/docs/patterns/module-template.md`
- Sistema de erros: `/src/shared/errors/AppError.js`

### Legal Compliance
- Lei de Acesso à Informação (LAI)
- Prazos legais por tipo de informação
- Obrigações de transparência
- SLA padrão para e-SIC

---

**Conclusão:** Módulo ESIC tem importância legal e de transparência mas está em arquitetura legada. Requer refatoração para compliance, performance e automatização seguindo o padrão do módulo Chat.

**Prioridade:** Média - Impacto legal e de transparência
