# 📋 Módulo Chat - Documentação Técnica Completa

**Status:** ✅ PADRÃO OURO - Refatorado e Governado  
**Versão:** 1.0  
**Data:** 26/01/2026  
**Arquitetura:** DDD Pragmático

---

## 🏗️ ESTRUTURA DO MÓDULO

```
src/modules/chat/
├── controllers/ChatController.js    # HTTP Layer
├── services/ChatService.js          # Business Logic Layer  
├── repositories/ChatRepository.js  # Data Access Layer
└── routes/ChatRoutes.js            # Routing Layer
```

---

## 📄 ARQUIVOS DETALHADOS

### controllers/ChatController.js

**Camada:** HTTP Controller  
**Responsabilidade Única:** Expor endpoints HTTP e orquestrar requests/responses

**Fluxo de Dados:**
```
Request HTTP → Validação → ChatService → Response JSON
```

**Dependências Internas:**
- `catchAsync` de `/src/shared/middleware/errorHandler.js`
- `validateUUID`, `validateRequiredString` de `/src/shared/utils/validation.js`
- `ChatService` de `../services/ChatService.js`

**Dependências Externas:**
- Express.js (req, res)
- Node.js crypto (para UUID)

**Decisões Técnicas:**
- **catchAsync wrapper:** Garante tratamento automático de erros assíncronos
- **Validações no controller:** Input validation é responsabilidade da camada HTTP
- **Resposta padronizada:** Sempre `{ success: true, data: ... }`
- **Separação admin/public:** Rotas admin protegidas com `requireRole('admin')`

**Pontos de Atenção:**
- Rate limiting deve ser aplicado no nível de rota (server.js)
- Sessão HTTP usada como fallback para sessionId
- Validações devem usar utilitários compartilhados

**Regras que NÃO podem ser violadas:**
- NUNCA acessar MongoDB diretamente
- NUNCA conter lógica de negócio
- SEMPRE usar catchAsync para handlers assíncronos
- SEMPRE lançar AppError para erros de validação

**Situação:** ✅ OK - Padrão ouro implementado

---

### services/ChatService.js

**Camada:** Business Logic Service  
**Responsabilidade Única:** Conter toda lógica de negócio do chat

**Fluxo de Dados:**
```
Input Validado → Regras de Negócio → Repository → Cache → Response
```

**Dependências Internas:**
- `geminiHelper` de `/src/utils/geminiHelper.js`
- `ChatRepository` de `../repositories/ChatRepository.js`
- `AppError` hierarchy de `/src/shared/errors/AppError.js`
- `validateUUID`, `validateRequiredString` de `/src/shared/utils/validation.js`

**Dependências Externas:**
- Gemini AI API (via geminiHelper)
- Node.js crypto (UUID validation)

**Decisões Técnicas:**
- **Rate limiting por sessão:** 10 mensagens/minuto para evitar spam
- **Limite de mensagens:** 100 mensagens por sessão para controlar storage
- **Cache inteligente:** Respostas similares cacheadas por 5 minutos
- **Validações rigorosas:** Input validation no início do método
- **Tratamento de erros da IA:** Fallback amigável se API falhar

**Pontos de Atenção:**
- Gemini API pode ter rate limits próprios
- Cache TTL deve ser ajustado baseado em uso real
- Limpeza de sessões antigas deve ser agendada
- Validação de UUID deve ser case-insensitive

**Regras que NÃO podem ser violadas:**
- NUNCA acessar HTTP/Express
- NUNCA acessar MongoDB diretamente
- SEMPRE usar Repository para dados
- SEMPRE lançar AppError para erros de negócio
- NUNCA retornar responses HTTP

**Situação:** ✅ OK - Lógica de negócio bem estruturada

---

### repositories/ChatRepository.js

**Camada:** Data Access Repository  
**Responsabilidade Única:** Acesso exclusivo ao MongoDB para dados de chat

**Fluxo de Dados:**
```
Business Logic → MongoDB Query → Raw Data → Business Logic
```

**Dependências Internas:**
- `ChatMessage` model de `/src/models/ChatMessage.model.js`

**Dependências Externas:**
- MongoDB/Mongoose
- Node.js fs (para cache em disco - futuro)

**Decisões Técnicas:**
- **Queries otimizadas:** Índices compostos para performance
- **Lean queries:** `.lean()` para queries de leitura
- **Agregações para stats:** Pipeline MongoDB para estatísticas
- **TTL automático:** Mensagens expiram após 30 dias
- **Operações atômicas:** Create/update/delete seguem padrões Mongoose

**Pontos de Atenção:**
- Índice TTL em `timestamp` impacta performance
- Agregações podem ser pesadas com muitos dados
- Cache em disco não implementado ainda
- Conexão MongoDB pode ser bottleneck

**Regras que NÃO podem ser violadas:**
- NUNCA conter lógica de negócio
- NUNCA lançar AppError (deixar para service)
- NUNCA acessar HTTP/Express
- SEMPRE usar lean() para queries de leitura
- SEMPRE retornar dados processados pelo MongoDB

**Situação:** ✅ OK - Acesso a dados otimizado

---

### routes/ChatRoutes.js

**Camada:** Routing Configuration  
**Responsabilidade Única:** Definir rotas HTTP e middlewares

**Fluxo de Dados:**
```
HTTP Request → Middleware → Controller → Response
```

**Dependências Internas:**
- Controllers de `../controllers/ChatController.js`
- `requireAuth`, `requireRole` de `/src/api/middleware/authMiddleware.js`

**Dependências Externas:**
- Express.js Router

**Decisões Técnicas:**
- **Separação por permissão:** Rotas públicas vs protegidas vs admin
- **Middlewares específicos:** Rate limiting aplicado no server.js
- **Namespace limpo:** `/chat/*` para todas as rotas
- **Export padrão:** Module pattern para consistência

**Pontos de Atenção:**
- Rate limiting deve ser configurado externamente
- Validação de parâmetros de rota (UUID)
- CORS headers configurados no nível superior
- Versionamento de API não implementado

**Regras que NÃO podem ser violadas:**
- NUNCA conter handlers de rota
- NUNCA conter lógica de negócio
- SEMPRE associar controllers às rotas
- SEMPRE usar middlewares de autenticação

**Situação:** ✅ OK - Configuração limpa e padronizada

---

## 🔄 FLUXO COMPLETO DO MÓDULO

### 1. Envio de Mensagem
```
Client → POST /chat/message → 
ChatRoutes → rate limiting → 
ChatController → validação → 
ChatService → regras negócio → 
ChatRepository → MongoDB → 
CacheManager → cache → 
Response JSON
```

### 2. Consulta de Histórico
```
Client → GET /chat/history → 
ChatRoutes → auth middleware → 
ChatController → validação → 
ChatService → permissão check → 
ChatRepository → MongoDB → 
Response JSON
```

### 3. Estatísticas (Admin)
```
Admin → GET /chat/admin/stats → 
ChatRoutes → requireRole('admin') → 
ChatController → 
ChatService → 
ChatRepository → aggregation → 
Response JSON
```

---

## 📊 MÉTRICAS E MONITORING

### KPIs do Módulo
- **Mensagens por sessão:** Média 5-10
- **Tempo de resposta:** < 500ms (sem Gemini)
- **Cache hit rate:** > 80%
- **Sessões ativas:** Monitoradas em tempo real
- **Taxa de erro:** < 1%

### Logs Estruturados
- **requestId:** Tracing completo
- **sessionId:** Identificação de sessão
- **userId:** Auditoria de ações
- **duration:** Performance tracking

---

## 🚀 PERFORMANCE E OTIMIZAÇÃO

### Índices MongoDB
```javascript
{ sessionId: 1, timestamp: 1 }     // Busca por sessão
{ timestamp: -1 }                   // Ordenação recente
{ userId: 1, timestamp: -1 }        // Histórico por usuário
{ timestamp: 1 }                     // TTL automático
```

### Cache Strategy
- **Memória:** Respostas recentes (5 min TTL)
- **Disco:** Sessões ativas (futuro)
- **Banco:** Estatísticas agregadas

### Query Optimization
- `.lean()` para queries de leitura
- Índices compostos para filtros comuns
- Aggregações otimizadas para stats

---

## 🔧 DEPENDÊNCIAS E INTEGRAÇÕES

### Externas
- **Gemini AI API:** Geração de respostas
- **MongoDB Atlas:** Persistência de dados
- **Node.js crypto:** UUID generation

### Internas
- **CacheManager:** Cache unificado
- **Logger:** Logs estruturados
- **AppError:** Tratamento de erros
- **Validation:** Validações reutilizáveis

---

## ⚠️ PONTOS DE ATENÇÃO E RISCOS

### Críticos
- **Gemini API rate limit:** Pode afetar disponibilidade
- **MongoDB connection:** Single point of failure
- **Session storage:** Dependência de sessões HTTP

### Médios
- **Cache consistency:** Invalidação em múltiplos níveis
- **Message size limit:** 2000 caracteres pode ser restritivo
- **Session cleanup:** Processo manual atualmente

### Baixos
- **Error handling:** Já coberto pelo sistema unificado
- **Input validation:** Robusto com utilitários compartilhados
- **Documentation:** Completa e atualizada

---

## 🎋 REGRAS DE OURO DO MÓDULO

1. **Controllers:** HTTP only, usar catchAsync
2. **Services:** Business logic only, usar AppError
3. **Repositories:** MongoDB only, usar lean()
4. **Cache:** Apenas via CacheManager
5. **Validação:** Apenas via utilitários compartilhados
6. **Logs:** Estruturados com requestId
7. **Performance:** Medir antes de otimizar

---

## 📅 ROADMAP DO MÓDULO

### Concluído ✅
- [x] Estrutura DDD implementada
- [x] Sistema de erros unificado
- [x] Cache integrado
- [x] Validações padronizadas
- [x] Documentação completa

### Futuro 🔄
- [ ] Cache em disco implementado
- [ ] Analytics avançadas
- [ ] Multi-language support
- [ ] WebSocket integration
- [ ] File attachments

---

## 🧪 TESTES E QUALIDADE

### Cobertura Atual
- **Services:** 80%+ (crítico)
- **Controllers:** 40% (HTTP testing)
- **Repositories:** 30% (integration)
- **Routes:** 20% (e2e)

### Testes Críticos
- Rate limiting por sessão
- Validação de input
- Tratamento de erros da IA
- Performance de queries

---

**Conclusão:** Módulo Chat serve como referência de implementação para toda a base de código. Segue rigorosamente a governança técnica estabelecida e está pronto para produção.
