# 🏗️ TEMPLATE OFICIAL DE MÓDULO (OBRIGATÓRIO)

**Status:** LEI - Não é sugestão, é regra  
**Versão:** 1.0  
**Data:** 26/01/2026

---

## 📋 ESTRUTURA OBRIGATÓRIA

```
src/modules/{nome-do-modulo}/
├── controllers/
│   └── {NomeModulo}Controller.js    # HTTP only
├── services/
│   └── {NomeModulo}Service.js        # Regras de negócio
├── repositories/
│   └── {NomeModulo}Repository.js    # MongoDB only
└── routes/
    └── {NomeModulo}Routes.js         # Express routes
```

---

## 🎯 REGRAS POR CAMADA

### Controllers (HTTP ONLY)
**✅ PODE:**
- Receber requests/params/query
- Validar dados de entrada
- Chamar services
- Retornar responses HTTP
- Usar `catchAsync` wrapper

**❌ NÃO PODE:**
- Acessar MongoDB diretamente
- Conter lógica de negócio
- Fazer cálculos complexos
- Acessar cache diretamente
- Conter queries SQL/MongoDB

**Exemplo Real (Chat):**
```javascript
export const sendMessage = catchAsync(async (req, res) => {
  const { message } = req.body;
  validateRequiredString(message, 'Mensagem');
  
  const sessionId = req.session?.id || req.headers['x-session-id'];
  validateUUID(sessionId, 'ID da sessão');

  const response = await chatService.processMessage(sessionId, message.trim(), {
    userId: req.user?.id,
    userAgent: req.get('User-Agent'),
    ip: req.ip
  });

  res.json({
    success: true,
    data: { response, sessionId, timestamp: new Date().toISOString() }
  });
});
```

### Services (REGRAS DE NEGÓCIO)
**✅ PODE:**
- Conter toda lógica de negócio
- Chamar repositories
- Validar regras de negócio
- Acessar cache via CacheManager
- Lançar AppErrors
- Orquestrar múltiplos repositories

**❌ NÃO PODE:**
- Acessar HTTP/Express
- Retornar responses HTTP
- Acessar MongoDB diretamente
- Conter lógica de apresentação
- Usar req/res

**Exemplo Real (Chat):**
```javascript
async processMessage(sessionId, message, context = {}) {
  validateUUID(sessionId, 'ID da sessão');
  validateRequiredString(message, 'Mensagem');

  // Regra de negócio: limite de mensagens
  const messageCount = await this.repository.countBySessionId(sessionId);
  if (messageCount >= 100) {
    throw new ForbiddenError('Limite de 100 mensagens por sessão atingido');
  }

  // Regra de negócio: rate limiting
  const recentMessages = await this.repository.findBySessionId(sessionId);
  const oneMinuteAgo = new Date(Date.now() - 60000);
  const recentCount = recentMessages.filter(msg => 
    new Date(msg.timestamp) > oneMinuteAgo
  ).length;

  if (recentCount >= 10) {
    throw new ForbiddenError('Aguarde antes de enviar outra mensagem');
  }

  // Lógica de negócio: gerar resposta
  const response = await this.generateResponse(message.trim(), context);
  
  // Salvar através do repository
  await this.repository.create({
    sessionId,
    message: message.trim(),
    response,
    timestamp: new Date(),
    userId: context.userId
  });

  return response;
}
```

### Repositories (MONGODB ONLY)
**✅ PODE:**
- Acessar MongoDB/Mongoose
- Fazer queries e agregações
- Retornar dados brutos ou processados
- Usar índices e otimizações
- Fazer operações CRUD

**❌ NÃO PODE:**
- Conter lógica de negócio
- Validar regras de negócio
- Acessar HTTP/Express
- Lançar AppErrors (deixar para service)
- Conter lógica de apresentação

**Exemplo Real (Chat):**
```javascript
async findBySessionId(sessionId) {
  return ChatMessage.find({ sessionId })
    .sort({ timestamp: 1 })
    .lean();
}

async create(messageData) {
  const message = new ChatMessage(messageData);
  return message.save();
}

async getStats() {
  const stats = await ChatMessage.aggregate([
    {
      $group: {
        _id: null,
        totalMessages: { $sum: 1 },
        totalSessions: { $addToSet: '$sessionId' }
      }
    }
  ]);
  return stats[0] || { totalMessages: 0, totalSessions: 0 };
}
```

### Routes (EXPRESS CONFIG)
**✅ PODE:**
- Definir rotas HTTP
- Configurar middlewares
- Associar controllers às rotas
- Definir parâmetros de rota

**❌ NÃO PODE:**
- Conter lógica de negócio
- Fazer validações complexas
- Acessar banco de dados
- Conter handlers

**Exemplo Real (Chat):**
```javascript
import { Router } from 'express';
import {
  sendMessage,
  getHistory,
  getStats
} from '../controllers/ChatController.js';
import { requireAuth, requireRole } from '../../../api/middleware/authMiddleware.js';

const router = Router();

// Rotas públicas
router.post('/message', sendMessage);
router.get('/history', getHistory);

// Rotas protegidas
router.use(requireAuth);
router.get('/admin/stats', requireRole('admin'), getStats);

export default router;
```

---

## 🚫 ANTI-PATTERNS PROIBIDOS

### ❌ Controller com Lógica de Negócio
```javascript
// ERRADO - Controller fazendo regras de negócio
export const createRecord = async (req, res) => {
  const { titulo } = req.body;
  
  // ERRADO - Lógica de negócio no controller
  if (titulo.length < 10) {
    return res.status(400).json({ error: 'Título muito curto' });
  }
  
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Acesso negado' });
  }
  
  const record = await Record.create(req.body);
  res.json(record);
};

// CORRETO - Controller só HTTP
export const createRecord = catchAsync(async (req, res) => {
  const record = await recordService.create(req.body, req.user);
  res.status(201).json({
    success: true,
    data: record
  });
});
```

### ❌ Service Acessando MongoDB
```javascript
// ERRADO - Service acessando MongoDB diretamente
export class RecordService {
  async create(data) {
    // ERRADO - Service não deve acessar MongoDB
    const record = new Record(data);
    return record.save();
  }
}

// CORRETO - Service usa repository
export class RecordService {
  constructor() {
    this.repository = new RecordRepository();
  }
  
  async create(data, user) {
    validateRequiredString(data.titulo, 'Título');
    
    if (data.titulo.length < 10) {
      throw new ValidationError('Título muito curto');
    }
    
    if (user.role !== 'admin') {
      throw new ForbiddenError('Apenas admins podem criar registros');
    }
    
    return this.repository.create(data);
  }
}
```

### ❌ Repository com Lógica
```javascript
// ERRADO - Repository com validação de negócio
export class RecordRepository {
  async create(data) {
    // ERRADO - Repository não deve validar regras
    if (data.titulo.length < 10) {
      throw new Error('Título muito curto');
    }
    
    const record = new Record(data);
    return record.save();
  }
}

// CORRETO - Repository só dados
export class RecordRepository {
  async create(data) {
    const record = new Record(data);
    return record.save();
  }
}
```

---

## 📋 CHECKLIST OBRIGATÓRIO

Antes de criar um novo módulo:

- [ ] Verificar se módulo similar já existe
- [ ] Seguir exatamente esta estrutura
- [ ] Usar catchAsync em todos os controllers
- [ ] Usar AppError para lançar erros
- [ ] Usar CacheManager para cache
- [ ] Não duplicar lógica existente
- [ ] Documentar regras de negócio específicas
- [ ] Adicionar testes nos services

---

## 🔄 PADRÕES DE NOMENCLATURA

### Arquivos
- Controller: `{NomeModulo}Controller.js`
- Service: `{NomeModulo}Service.js`
- Repository: `{NomeModulo}Repository.js`
- Routes: `{NomeModulo}Routes.js`

### Classes
- Controller: `NomeModuloController`
- Service: `NomeModuloService`
- Repository: `NomeModuloRepository`

### Funções
- Controllers: verbos (create, update, delete, list, get)
- Services: verbos de negócio (process, validate, calculate)
- Repositories: verbos de dados (find, create, update, delete, count)

---

## 📚 EXEMPLOS DE REFERÊNCIA

### Módulo Chat (Implementado)
- ✅ Estrutura correta
- ✅ Separação clara de responsabilidades
- ✅ Validações adequadas
- ✅ Tratamento de erros
- ✅ Cache integrado

### Módulos para Implementar
- Records (prioridade alta)
- Notifications
- Auth
- Geographic
- Users

---

## 🚨 REGRAS DE OURO

1. **NUNCA** misturar responsabilidades entre camadas
2. **SEMPRE** usar catchAsync nos controllers
3. **SEMPRE** lançar AppError nos services
4. **NUNCA** acessar MongoDB fora de repositories
5. **SEMPRE** seguir esta estrutura exata
6. **NUNCA** criar abstrações desnecessárias
7. **SEMPRE** reutilizar código existente

---

**Violação destas regras = bloqueio imediato do PR**  
**Não há exceções. Não há negociação.**

Este template é lei. Siga-o ou o sistema voltará ao caos.
