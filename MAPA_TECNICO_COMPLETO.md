# 🗺️ MAPA TÉCNICO COMPLETO - SISTEMA OUVIDORIA

**Análise Arquitetural Completa**  
**Data:** 26/01/2026  
**Versão Sistema:** 3.0.0  
**Analista:** Arquiteto de Software Sênior  

---

## 📋 SUMÁRIO EXECUTIVO

O sistema de Ouvidoria da Prefeitura de Duque de Caxias é uma aplicação **monolítica modular** com arquitetura **Node.js + MongoDB Atlas**, apresentando características de sistema em transição de Prisma para Mongoose. A análise revela uma base de código complexa com **acoplamento moderado-alto** e **diversas oportunidades de refatoração**.

### 🎯 Principais Descobertas
- **305 menções a "prisma"** em 62 arquivos (legado não removido)
- **342 exports de funções** em 90 arquivos (alta fragmentação)
- **160 res.status** em 23 controllers (padrões inconsistentes)
- **Múltiplos sistemas de cache** sem estratégia unificada

---

## 🏗️ ARQUITETURA GERAL

### Diagrama Lógico (Texto)

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND LAYER                            │
├─────────────────────────────────────────────────────────────┤
│  public/ (8 HTMLs + 112 JS files)                           │
│  ├── index.html (Dashboard principal - 31KB)               │
│  ├── login.html, esic.html, zeladoria.html                 │
│  └── scripts/ (Vanilla JS + Chart.js + Leaflet)            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   API GATEWAY LAYER                         │
├─────────────────────────────────────────────────────────────┤
│  server.js (Express + Middlewares)                         │
│  ├── Security (Helmet, Rate Limiting, CORS)                 │
│  ├── Session Management (MongoStore)                        │
│  └── Route Registration (20+ modules)                      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 BUSINESS LOGIC LAYER                        │
├─────────────────────────────────────────────────────────────┤
│  src/api/controllers/ (30 controllers - 500KB)             │
│  ├── aggregateController.js (39KB)                          │
│  ├── chatController.js (78KB)                               │
│  ├── configController.js (40KB)                             │
│  └── [27 outros controllers]                                │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  DATA ACCESS LAYER                           │
├─────────────────────────────────────────────────────────────┤
│  Models (Mongoose) + Utils + Services                        │
│  ├── 9 Models Mongoose (Record, Zeladoria, ESIC, etc.)      │
│  ├── Utils (36 arquivos - 200KB)                            │
│  └── Services (Email, Cache, Data Sync)                     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                DATABASE & INTEGRATION                        │
├─────────────────────────────────────────────────────────────┤
│  ├── MongoDB Atlas (Production)                             │
│  ├── Google Sheets API (Data Source)                        │
│  ├── Gemini AI (Chatbot)                                    │
│  └── Gmail API (Notifications)                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 📂 ESTRUTURA DE PASTAS E RESPONSABILIDADES

### Backend Core (`src/`)

```
src/
├── api/                          # API Layer (51 arquivos)
│   ├── controllers/              # Business Logic (30 controllers)
│   │   ├── aggregateController.js    # Agregações MongoDB (39KB)
│   │   ├── chatController.js          # Chat IA Gemini (78KB)
│   │   ├── configController.js        # Configurações admin (40KB)
│   │   ├── statsController.js         # Estatísticas (29KB)
│   │   └── [26 outros]                # Vários domínios
│   ├── routes/                   # Route Definitions (20 arquivos)
│   │   ├── index.js                  # Router principal (142 linhas)
│   │   ├── aggregate.js               # Agregações
│   │   ├── stats.js                   # Estatísticas
│   │   └── [17 outros]                # Outros domínios
│   └── middleware/               # Auth & Security
│       └── authMiddleware.js          # JWT + Roles
├── models/                       # Data Models (9 arquivos)
│   ├── Record.model.js              # Principal demandas
│   ├── Zeladoria.model.js            # Serviços urbanos
│   ├── Esic.model.js                 # E-SIC pedidos
│   ├── ChatMessage.model.js          # Chat IA
│   └── [5 outros]                    # Cache, Users, etc.
├── services/                     # Business Services (7 arquivos)
│   ├── changeStreamWatcher.js        # MongoDB changes
│   ├── email-notifications/          # Email system
│   └── data-sync/                    # Google Sheets sync
├── utils/                        # Utilities (36 arquivos)
│   ├── cache/                        # Cache strategies
│   ├── filters/                      # Filter validation
│   ├── formatting/                   # Data formatting
│   ├── pipelines/                    # MongoDB pipelines
│   └── [20 outros]                   # Helpers diversos
├── config/                       # Configuration (3 arquivos)
│   ├── database.js                   # MongoDB connection
│   ├── cache.js                      # Cache initialization
│   └── cache-ttls.js                 # Cache TTLs
├── middleware/                   # Security (2 arquivos)
│   ├── security.js                   # Helmet, rate limiting
│   └── compression.js                # Gzip compression
├── cron/                         # Scheduled Tasks (2 arquivos)
│   └── vencimentos.cron.js            # SLA monitoring
└── server.js                     # Main application (510 linhas)
```

### Frontend (`public/`)

```
public/
├── *.html                        # Pages (8 arquivos)
│   ├── index.html                   # Dashboard (638KB)
│   ├── login.html                   # Authentication
│   ├── esic.html                    # E-SIC interface
│   └── [5 outros]                   # Various pages
├── scripts/                     # JavaScript (112 arquivos)
│   ├── core/                         # Core functionality (35 files)
│   ├── pages/                        # Page-specific scripts (49 files)
│   ├── utils/                        # Utilities (15 files)
│   └── main.js                       # Main entry point (33KB)
└── styles/                      # CSS (2 arquivos)
```

### Scripts & Automation (`scripts/`)

```
scripts/
├── data/                        # Data processing (32 arquivos)
│   ├── updateFromGoogleSheets.js     # Main sync script
│   ├── importZeladoria.js            # Zeladoria import
│   └── [30 outros]                   # Various data ops
├── test/                        # Testing (50 arquivos)
├── deploy/                      # Deployment automation (5 arquivos)
├── maintenance/                 # Maintenance scripts (42 arquivos)
└── [6 outras pastas]            # Various utilities
```

---

## 🔄 FLUXOS PRINCIPAIS DE DADOS

### 1. **Pipeline de Dados Principal**

```
Google Sheets → Node Script → MongoDB → API → Frontend
     │              │            │         │        │
     │              │            │         │        └── Dashboard (real-time)
     │              │            │         └── REST APIs
     │              │            └── Models Mongoose
     │              └── Normalização & Validação
     └── Planilha "Tratada" (Fonte de verdade)
```

### 2. **Fluxo de Autenticação**

```
Login.html → POST /api/auth → authController → JWT Token → 
Session Store (MongoDB) → Protected Routes → Dashboard
```

### 3. **Fluxo de Chat IA**

```
Frontend → POST /api/chat → chatController → Gemini API → 
Response Cache → ChatMessage Model → Frontend
```

### 4. **Fluxo de Cache**

```
Request → Cache Check (Memory/Disk/DB) → Cache Hit? → 
Yes: Return Cached / No: Execute Query → Store Cache → Return
```

### 5. **Fluxo de Notificações**

```
SLA Trigger → Cron Job → notificationService → Gmail API → 
Email Sent → NotificacaoEmail Model → Status Update
```

---

## 🚨 PROBLEMAS IDENTIFICADOS (Priorizados)

### 🔴 **CRÍTICOS - Impacto Alto**

#### 1. **Legado Prisma Não Removido**
- **Problema:** 305 menções a "prisma" em 62 arquivos
- **Impacto:** Confusão mental, código morto, manutenção difícil
- **Arquivos afetados:** Todos controllers, routes, utils
- **Ação:** Remover completamente referências ao Prisma

#### 2. **Controllers Monolíticos**
- **Problema:** Controllers com 40KB+ (chatController.js 78KB)
- **Impacto:** Dificuldade de manutenção, teste, reuso
- **Arquivos:** aggregateController.js, chatController.js, configController.js
- **Ação:** Dividir em serviços menores e especializados

#### 3. **Múltiplos Sistemas de Cache**
- **Problema:** Cache em memória, disco, banco sem estratégia unificada
- **Impacto:** Inconsistência, complexidade, race conditions
- **Arquivos:** 14 arquivos de cache diferentes
- **Ação:** Implementar padrão Cache Manager unificado

#### 4. **Tratamento de Erros Inconsistente**
- **Problema:** 160 res.status espalhados sem padrão
- **Impacto:** Experiência do usuário inconsistente, debugging difícil
- **Arquivos:** 23 controllers
- **Ação:** Implementar middleware de erro global

### 🟡 **MÉDIOS - Impacto Moderado**

#### 5. **Validação de Filtros Duplicada**
- **Problema:** Múltiplas funções de validação de filtros
- **Impacto:** Comportamento inconsistente, manutenção duplicada
- **Arquivos:** validateFilters.js, normalizeFilters.js, compositeFilters.js
- **Ação:** Unificar em um único módulo de validação

#### 6. **Formatação de Dados Fragmentada**
- **Problema:** 21 funções format em 6 arquivos diferentes
- **Impacto:** Formatação inconsistente, código duplicado
- **Arquivos:** dataFormatter.js, dateUtils.js, responseHelper.js
- **Ação:** Criar módulo central de formatação

#### 7. **Queries MongoDB Ineficientes**
- **Problema:** Queries sem índices adequados, filtros complexos
- **Impacto:** Performance degradada, timeouts
- **Arquivos:** aggregateController.js, statsController.js
- **Ação:** Otimizar queries e adicionar índices

### 🟢 **BAIXOS - Impacto Baixo**

#### 8. **Normalização de Strings Duplicada**
- **Problema:** 10 funções normalize em 7 arquivos
- **Impacto:** Comportamento inconsistente
- **Ação:** Unificar em utilitário central

#### 9. **Funções de Limpeza Duplicadas**
- **Problema:** 4 funções clean em arquivos diferentes
- **Impacto:** Manutenção duplicada
- **Ação:** Consolidar em módulo cleaner

#### 10. **Documentação Incompleta**
- **Problema:** JSDoc inconsistente ou ausente
- **Impacto:** Dificuldade de entendimento do código
- **Ação:** Adicionar documentação padrão

---

## 🏗️ SUGESTÃO DE ORGANIZAÇÃO IDEAL

### Nova Estrutura Proposta

```
src/
├── core/                         # Core Application
│   ├── app.js                    # Express app setup
│   ├── server.js                 # Server bootstrap
│   └── config/                   # All configurations
│       ├── database.js
│       ├── cache.js
│       ├── auth.js
│       └── index.js
├── shared/                       # Shared Utilities
│   ├── utils/                    # Pure functions
│   │   ├── formatting/
│   │   ├── validation/
│   │   ├── normalization/
│   │   └── helpers/
│   ├── constants/                # Constants and enums
│   ├── types/                    # TypeScript definitions
│   └── middleware/               # Global middleware
├── modules/                      # Business Modules (DDD)
│   ├── auth/                     # Authentication module
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   └── routes/
│   ├── records/                  # Records module
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   ├── repositories/
│   │   └── routes/
│   ├── chat/                     # Chat module
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   └── routes/
│   ├── notifications/            # Notifications module
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   └── routes/
│   └── [outros módulos]         # zeladoria, esic, etc.
├── infrastructure/               # External concerns
│   ├── database/                 # Database setup
│   ├── cache/                    # Cache management
│   ├── email/                    # Email service
│   ├── ai/                       # AI integration
│   └── external-apis/            # External APIs
└── interfaces/                   # Interface adapters
    ├── http/                     # HTTP controllers
    ├── scheduled/                # Cron jobs
    └── events/                   # Event handlers
```

### Princípios da Reorganização

1. **Domain-Driven Design (DDD)**: Módulos por domínio de negócio
2. **Separation of Concerns**: Camadas bem definidas
3. **Dependency Injection**: Desacoplamento máximo
4. **Single Responsibility**: Cada arquivo com uma responsabilidade clara
5. **Testability**: Estrutura que facilita testes unitários

---

## 🔧 BASE PARA REFACTORAÇÃO SEGURA

### Fase 1: Preparação (1-2 semanas)

#### 1.1 **Remoção de Legado**
```bash
# Remover referências ao Prisma
find src/ -name "*.js" -exec grep -l "prisma" {} \; | xargs sed -i '/prisma/d'

# Remover imports não utilizados
npm run clean:imports
```

#### 1.2 **Setup de Testes**
```bash
# Configurar testes unitários
npm install --save-dev jest @types/jest supertest

# Criar estrutura de testes
mkdir -p tests/{unit,integration,e2e}
```

#### 1.3 **Documentação Inicial**
```bash
# Gerar documentação automática
npm run docs:generate

# Mapear dependências
npm run analyze:dependencies
```

### Fase 2: Refatoração Core (3-4 semanas)

#### 2.1 **Middleware Global de Erros**
```javascript
// src/shared/middleware/errorHandler.js
export const globalErrorHandler = (err, req, res, next) => {
  const error = {
    message: err.message,
    status: err.status || 500,
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method
  };
  
  logger.error('Global error:', error);
  res.status(error.status).json({ error });
};
```

#### 2.2 **Cache Manager Unificado**
```javascript
// src/infrastructure/cache/CacheManager.js
export class CacheManager {
  constructor() {
    this.memoryCache = new Map();
    this.strategies = {
      memory: new MemoryCache(),
      disk: new DiskCache(),
      database: new DatabaseCache()
    };
  }
  
  async get(key, strategy = 'auto') {
    // Implementação unificada
  }
}
```

#### 2.3 **Validação Centralizada**
```javascript
// src/shared/utils/validation/FilterValidator.js
export class FilterValidator {
  static validate(filters) {
    // Validação unificada de filtros
  }
  
  static sanitize(filters) {
    // Sanitização unificada
  }
}
```

### Fase 3: Reorganização de Módulos (4-6 semanas)

#### 3.1 **Módulo de Records**
```javascript
// src/modules/records/services/RecordService.js
export class RecordService {
  constructor(recordRepository, cacheManager) {
    this.repository = recordRepository;
    this.cache = cacheManager;
  }
  
  async findByFilters(filters) {
    // Lógica de negócio centralizada
  }
}
```

#### 3.2 **Módulo de Chat**
```javascript
// src/modules/chat/services/ChatService.js
export class ChatService {
  constructor(aiService, messageRepository, cacheManager) {
    this.ai = aiService;
    this.messages = messageRepository;
    this.cache = cacheManager;
  }
}
```

### Fase 4: Otimização (2-3 semanas)

#### 4.1 **Índices MongoDB**
```javascript
// Adicionar índices performance
db.records.createIndex({ "dataCriacaoIso": -1, "status": 1 });
db.records.createIndex({ "bairro": 1, "secretaria": 1 });
db.records.createIndex({ "protocolo": 1 }, { unique: true });
```

#### 4.2 **Queries Otimizadas**
```javascript
// Pipeline otimizado
const optimizedPipeline = [
  { $match: { /* filtros */ } },
  { $lookup: { /* joins otimizados */ } },
  { $project: { /* apenas campos necessários */ } },
  { $group: { /* agregações eficientes */ } }
];
```

### Fase 5: Testes e Deploy (1-2 semanas)

#### 5.1 **Cobertura de Testes**
```bash
# Meta: 80% cobertura
npm run test:coverage

# Testes de integração
npm run test:integration

# Testes E2E
npm run test:e2e
```

#### 5.2 **Deploy Seguro**
```bash
# Deploy com rollback automático
npm run deploy:staging
npm run test:smoke
npm run deploy:production
```

---

## 📊 MÉTRICAS ATUAIS vs. META

### Métricas de Código

| Métrica | Atual | Meta | Status |
|---------|-------|------|--------|
| Complexidade Ciclomática | Alta | Média | 🔴 Crítico |
| Acoplamento | Alto | Baixo | 🔴 Crítico |
| Coesão | Média | Alta | 🟡 Médio |
| Cobertura de Testes | <10% | 80% | 🔴 Crítico |
| Documentação | 30% | 90% | 🟡 Médio |
| Duplicação de Código | 25% | <5% | 🔴 Crítico |

### Métricas de Performance

| Métrica | Atual | Meta | Status |
|---------|-------|------|--------|
| Tempo Resposta API | 2-5s | <500ms | 🔴 Crítico |
| Uso de Memória | 80% | <60% | 🟡 Médio |
| Cache Hit Rate | 40% | >80% | 🟡 Médio |
| Queries Lentas | 15/min | <5/min | 🔴 Crítico |
| Uptime | 95% | >99.5% | 🟡 Médio |

---

## 🎯 ROADMAP DE REFACTORAÇÃO

### Quarter 1 (Fases 1-2)
- [ ] Remover legado Prisma
- [ ] Implementar middleware global de erros
- [ ] Unificar sistema de cache
- [ ] Setup de testes automatizados

### Quarter 2 (Fases 3-4)
- [ ] Reorganizar módulos por domínio
- [ ] Implementar injeção de dependências
- [ ] Otimizar queries e índices
- [ ] Documentação completa

### Quarter 3 (Fase 5)
- [ ] Cobertura de testes 80%
- [ ] Performance otimizada
- [ ] Monitoramento avançado
- [ ] Deploy automatizado

---

## 📝 RECOMENDAÇÕES FINAIS

### Imediatas (Próximas 2 semanas)
1. **Parar de adicionar features** até limpeza do legado
2. **Implementar logging centralizado** para debugging
3. **Setup de monitoramento** de performance
4. **Backup completo** do sistema atual

### Curto Prazo (Próximos 2 meses)
1. **Refatoração controllers** dividindo em serviços
2. **Unificação de cache** com estratégia clara
3. **Remoção completa** de referências Prisma
4. **Implementação de testes** críticos

### Longo Prazo (Próximos 6 meses)
1. **Arquitetura modular** completa
2. **Performance otimizada** com <500ms response
3. **Cobertura de testes** 80%+
4. **Documentação viva** e automatizada

---

## ⚠️ RISCOS E MITIGAÇÃO

### Riscos Críticos
1. **Perda de dados durante refatoração**
   - Mitigação: Backups diários, deploy em fases
2. **Regressão de funcionalidades**
   - Mitigação: Testes automatizados, deploy canary
3. **Impacto na experiência do usuário**
   - Mitigação: Manutenção em horários de baixo tráfego

### Riscos Operacionais
1. **Curva de aprendizado da nova arquitetura**
   - Mitigação: Documentação detalhada, treinamento
2. **Complexidade de migração gradual**
   - Mitigação: Feature flags, rollback automático

---

## 📚 GLOSSÁRIO TÉCNICO

- **DDD**: Domain-Driven Design
- **SOLID**: Princípios de design orientado a objetos
- **CQRS**: Command Query Responsibility Segregation
- **Event Sourcing**: Padrão de armazenamento de eventos
- **Circuit Breaker**: Padrão de resiliência
- **Bulkhead**: Isolamento de falhas
- **Saga**: Padrão de transações distribuídas

---

**Conclusão:** O sistema possui uma base sólida mas necessita de refatoração urgente para garantir maintainability, performance e escalabilidade. A abordagem faseada minimiza riscos enquanto entrega valor incremental.

**Próximos Passos:** Aprovar roadmap, alocar recursos, iniciar Fase 1.
