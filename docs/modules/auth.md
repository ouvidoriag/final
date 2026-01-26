# 📋 Módulo Auth - Documentação Técnica

**Status:** 🔄 REFACTORAR - Padrão Antigo Detectado  
**Versão:** Legacy  
**Prioridade:** Alta  
**Arquitetura:** Necessita migração para DDD

---

## 🏗️ ESTRUTURA ATUAL (LEGADO)

```
src/api/controllers/authController.js    # Controller monolítico
src/models/User.model.js                # Model Mongoose
src/api/middleware/authMiddleware.js     # Middleware de autenticação
```

**Estrutura Desejada (Padrão Chat):**
```
src/modules/auth/
├── controllers/AuthController.js
├── services/AuthService.js
├── repositories/UserRepository.js
└── routes/AuthRoutes.js
```

---

## 📄 ARQUIVOS ATUAIS

### controllers/authController.js

**Camada:** HTTP Controller (Monolítico)  
**Responsabilidade Única:** Gerenciar login, logout e registro (VIOLAÇÃO: contém lógica de negócio e criptografia)

**Fluxo de Dados:**
```
Request HTTP → Validação Manual → Bcrypt → MongoDB → Response JSON
```

**Dependências Internas:**
- `User` model de `/src/models/User.model.js`
- `logger` de `/src/utils/logger.js`

**Dependências Externas:**
- `bcrypt` para criptografia
- MongoDB/Mongoose
- Express.js (req, res)

**Decisões Técnicas (PROBLEMAS):**
- **Criptografia no controller:** Lógica de segurança misturada com HTTP
- **Validação manual:** Sem uso de utilitários compartilhados
- **Tratamento de erros:** Try/catch manual (legado)
- **Session management:** Misturado com lógica de negócio
- **Password policies:** Implementadas manualmente

**Pontos de Atenção:**
- **Segurança:** Criptografia em camada errada
- **Manutenibilidade:** Lógica complexa no controller
- **Testing:** Difícil de isolar criptografia
- **Escalabilidade:** Session management não otimizado

**Regras que SÃO violadas:**
- ❌ Contém lógica de negócio (criptografia, validação)
- ❌ Contém lógica de segurança (bcrypt)
- ❌ Não usa sistema de erros unificado
- ❌ Não usa validações compartilhadas
- ❌ Não usa catchAsync
- ❌ Mistura responsabilidades (HTTP + Segurança)

**Situação:** 🔄 REFACTORAR - Urgente (Segurança)

---

### middleware/authMiddleware.js

**Camada:** Middleware  
**Responsabilidade Única:** Verificação de autenticação e autorização

**Dependências Internas:**
- `User` model de `/src/models/User.model.js`
- `jwt` para tokens

**Decisões Técnicas:**
- **JWT tokens:** Padrão de mercado
- **Role-based access:** Controle por papéis
- **Session validation:** Verificação de sessão

**Situação:** ✅ OK - Funcionalidade adequada

---

## 🔍 ANÁLISE DE PROBLEMAS

### 1. **Segurança**
- **Criptografia no controller:** Violação de separação de responsabilidades
- **Password policies:** Sem validação robusta
- **Session management:** Sem proteção contra session hijacking

### 2. **Arquitetural**
- **Monolítico:** Controller faz tudo
- **Acoplamento alto:** Direto no MongoDB e bcrypt
- **Sem separação:** Lógica misturada com apresentação

### 3. **Manutenibilidade**
- **Code duplication:** Lógica repetida
- **Error handling:** Inconsistente
- **Testing:** Difícil de testar criptografia

---

## 🎯 PLANO DE REFACTORAÇÃO

### Fase 1: Extratar Repository
```javascript
// src/modules/auth/repositories/UserRepository.js
export class UserRepository {
  async findByUsername(username) {
    return User.findOne({ username }).lean();
  }
  
  async create(userData) {
    const user = new User(userData);
    return user.save();
  }
  
  async findById(id) {
    return User.findById(id).lean();
  }
  
  async updateLastLogin(id) {
    return User.findByIdAndUpdate(
      id, 
      { lastLogin: new Date() },
      { new: true }
    );
  }
}
```

### Fase 2: Criar Service
```javascript
// src/modules/auth/services/AuthService.js
export class AuthService {
  constructor() {
    this.repository = new UserRepository();
  }
  
  async register(userData) {
    // Validações robustas
    this.validateUserData(userData);
    
    // Verificar usuário existente
    const existingUser = await this.repository.findByUsername(userData.username);
    if (existingUser) {
      throw new ConflictError('Usuário já existe');
    }
    
    // Password policies
    this.validatePassword(userData.password);
    
    // Criptografia
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    // Criar usuário
    const user = await this.repository.create({
      ...userData,
      password: hashedPassword,
      createdAt: new Date()
    });
    
    // Remover senha do retorno
    delete user.password;
    return user;
  }
  
  async login(username, password) {
    // Buscar usuário
    const user = await this.repository.findByUsername(username);
    if (!user) {
      throw new UnauthorizedError('Credenciais inválidas');
    }
    
    // Verificar senha
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      throw new UnauthorizedError('Credenciais inválidas');
    }
    
    // Atualizar último login
    await this.repository.updateLastLogin(user._id);
    
    // Gerar token
    const token = this.generateToken(user);
    
    return {
      user: this.sanitizeUser(user),
      token
    };
  }
  
  validatePassword(password) {
    // Password policies robustas
    if (password.length < 8) {
      throw new ValidationError('Senha deve ter pelo menos 8 caracteres');
    }
    
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(password)) {
      throw new ValidationError('Senha deve conter maiúsculas, minúsculas, números e caracteres especiais');
    }
  }
  
  generateToken(user) {
    return jwt.sign(
      { 
        id: user._id, 
        username: user.username, 
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
  }
  
  sanitizeUser(user) {
    const { password, ...sanitized } = user;
    return sanitized;
  }
}
```

### Fase 3: Refatorar Controller
```javascript
// src/modules/auth/controllers/AuthController.js
export const register = catchAsync(async (req, res) => {
  const userData = authService.validateRegistrationData(req.body);
  
  const user = await authService.register(userData);
  
  res.status(201).json({
    success: true,
    data: { user }
  });
});

export const login = catchAsync(async (req, res) => {
  const { username, password } = req.body;
  
  validateRequiredString(username, 'Username');
  validateRequiredString(password, 'Senha');
  
  const result = await authService.login(username, password);
  
  res.json({
    success: true,
    data: result
  });
});
```

---

## 📊 MÉTRICAS ATUAIS

### Segurança
- **Password strength:** Validação básica
- **Session timeout:** 24h (adequado)
- **Rate limiting:** Ausente
- **Brute force protection:** Ausente

### Performance
- **Login time:** 500ms - 2s (bcrypt)
- **Registration time:** 1-3s
- **Memory usage:** Médio

### Qualidade
- **Cyclomatic complexity:** Alta
- **Code duplication:** Média
- **Test coverage:** 0% (difícil de testar)

---

## 🚀 OPORTUNIDADES DE MELHORIA

### 1. **Segurança Imediata**
- Implementar rate limiting
- Password policies robustas
- Two-factor authentication
- Session security improvements

### 2. **Qualidade de Código**
- Separar responsabilidades
- Mover criptografia para service
- Usar sistema de erros unificado
- Implementar validações compartilhadas

### 3. **Performance**
- Cache de sessões
- Otimização de queries
- Connection pooling
- Async operations

---

## 🔧 DEPENDÊNCIAS NECESSÁRIAS

### Para Refatoração
- `catchAsync` de `/src/shared/middleware/errorHandler.js`
- `AppError` hierarchy de `/src/shared/errors/AppError.js`
- Validações de `/src/shared/utils/validation.js`
- `bcrypt` (já existente)
- `jsonwebtoken` (já existente)

### Configurações Adicionais
- Rate limiting middleware
- Session security configurations
- Password policy configurations
- JWT secret rotation

---

## ⚠️ RISCOS E MITIGAÇÃO

### Críticos
- **Security vulnerabilities:** Criptografia exposta
- **Password security:** Políticas fracas
- **Session hijacking:** Falta de proteção
- **Brute force attacks:** Sem proteção

### Médios
- **Performance degradation:** Queries não otimizadas
- **Maintenance difficulty:** Código acoplado
- **Testing complexity:** Lógica misturada

---

## 📋 ROADMAP DE MIGRAÇÃO

### Sprint 1 (Crítico - Segurança)
- [ ] Criar UserRepository
- [ ] Mover criptografia para AuthService
- [ ] Implementar validações robustas
- [ ] Adicionar rate limiting

### Sprint 2 (Performance)
- [ ] Implementar cache de sessões
- [ ] Otimizar queries de usuário
- [ ] Implementar monitoring
- [ ] Adicionar two-factor auth

### Sprint 3 (Qualidade)
- [ ] Criar testes de segurança
- [ ] Implementar auditoria
- [ ] Password policies avançadas
- [ ] Session management melhorado

---

## 🎯 BENEFÍCIOS ESPERADOS

### Imediatos
- **Security:** Criptografia isolada e testável
- **Maintainability:** Código separado e seguro
- **Performance:** Cache e otimizações

### Longo Prazo
- **Scalability:** Arquitetura preparada
- **Compliance:** Padrões de segurança
- **Innovation:** Base sólida para features

---

## 📚 REFERÊNCIAS

### Padrão a Seguir
- Estrutura do módulo Chat: `/docs/modules/chat.md`
- Template oficial: `/docs/patterns/module-template.md`
- Sistema de erros: `/src/shared/errors/AppError.js`

### Security Best Practices
- OWASP Authentication Guidelines
- JWT Best Practices
- Password Security Standards
- Session Management Guidelines

---

**Conclusão:** Módulo Auth é crítico para segurança e está em arquitetura legada com problemas sérios. Requer refatoração urgente seguindo o padrão do módulo Chat para garantir segurança, performance e mantenibilidade.

**Prioridade:** Alta - Risco de segurança direto
