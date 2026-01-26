## ESCOPO FECHADO
Este refactor NÃO irá:
- Alterar contratos de API
- Alterar formato de token
- Alterar hashing existente
- Introduzir novas features

Objetivo único: mover lógica sensível para AuthService.

---

# 🚨 PROMPT OFICIAL - REFACTORAÇÃO DO AUTH MODULE (P0)

**Status:** 🎯 PRONTO PARA EXECUÇÃO  
**Prioridade:** P0 - Risco Crítico de Segurança  
**Timeline:** 5-7 dias  
**Risco:** Vulnerabilidade de segurança aberta

---

## 🎯 CONTEXTO OBRIGATÓRIO

Você é um engenheiro de software sênior responsável por refatorar um módulo de autenticação com risco crítico de segurança.

**Contexto obrigatório:**
- Arquitetura DDD pragmática já estabelecida
- Sistema de erros unificado implementado
- CacheManager unificado ativo
- Template oficial definido em `/docs/patterns/module-template.md`
- Governança técnica já implementada

**Módulo atual:** `src/api/controllers/authController.js`
- **Problema:** 312 linhas com criptografia no controller (risco P0)
- **Impacto:** Vulnerabilidade de segurança direta

---

## 🔍 ANÁLISE DE RISCOS ATUAIS

### 🔴 **Riscos de Segurança Críticos**
- **Criptografia no HTTP Controller:** Violação de separação de responsabilidades
- **Input validation manual:** Sem validações robustas centralizadas
- **Session management:** Sem proteção contra session hijacking
- **Password policies:** Implementação fraca e inconsistente

### 🟡 **Riscos de Qualidade**
- **Monolítico:** Controller com múltiplas responsabilidades
- **Error handling:** Manual e inconsistente
- **Testing:** Difícil de isolar criptografia para testes
- **Maintainability:** Código acoplado e complexo

### 🟢 **Riscos de Performance**
- **Password hashing:** Sem cache de operações repetitivas
- **Database queries:** Sem otimização específica
- **Session storage:** Ineficiente em escala

---

## 📋 ARQUITETURA ATUAL

### 📄 Arquivos a Serem Alterados
```
src/api/controllers/authController.js    # 312 linhas (MONOLÍTICO)
src/models/User.model.js                # Model Mongoose
src/api/middleware/authMiddleware.js     # Middleware de autenticação
```

### 📄 Estrutura Desejada (Padrão Chat)
```
src/modules/auth/
├── controllers/AuthController.js    # HTTP only (≤50 linhas)
├── services/AuthService.js          # Business logic (segurança)
├── repositories/UserRepository.js    # Data access only
└── routes/AuthRoutes.js            # Routing configuration
```

---

## 🎯 OBJETIVO DA REFACTORAÇÃO

### ✅ **DEFINIÇÃO DE "AUTH CONCLUÍDO"**
O módulo Auth será considerado concluído apenas quando:

**Critérios Obrigatórios:**
- [ ] Nenhuma função de criptografia no controller
- [ ] AuthService criado e testado isoladamente
- [ ] Tokens gerados apenas no service
- [ ] Controller com ≤ 50 linhas
- [ ] Zero res.status fora do middleware
- [ ] Nenhum acesso direto ao MongoDB fora do repository
- [ ] Todos os erros usam AppError hierarchy

**Critérios de Qualidade:**
- [ ] Testes de segurança implementados
- [ ] Performance otimizada (cache de senhas)
- [ ] Documentação completa gerada
- [ ] Zero regressões funcionais

---

## 🚀 ESTRATÉGIA DE REFACTORAÇÃO

### 📅 **Semana 1: Extração de Lógica de Segurança**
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
    
    // Password policies robustas
    this.validatePassword(userData.password);
    
    // Criptografia isolada
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    // Criar usuário
    return this.repository.create({
      ...userData,
      password: hashedPassword
    });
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
    
    // Gerar token
    const token = this.generateToken(user);
    
    return { user: this.sanitizeUser(user), token };
  }
  
  validatePassword(password) {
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
    const { password, ...sanitized } = user.toObject();
    return sanitized;
  }
}
```

### 📅 **Semana 2: Refatoração do Controller**
```javascript
// src/modules/auth/controllers/AuthController.js
import { catchAsync } from '../../../shared/middleware/errorHandler.js';
import { AuthService } from '../services/AuthService.js';
import { 
  validateRequiredString, 
  validateEmail 
} from '../../../shared/utils/validation.js';

const authService = new AuthService();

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

### 📅 **Semana 3: Testes e Deploy**
```javascript
// tests/unit/services/AuthService.test.js
describe('AuthService', () => {
  let authService;
  let mockRepository;
  
  beforeEach(() => {
    mockRepository = createMockRepository();
    authService = new AuthService();
    authService.repository = mockRepository;
  });
  
  describe('register', () => {
    it('should hash password correctly', async () => {
      const userData = {
        username: 'testuser',
        password: 'Test@123'
      };
      
      const user = await authService.register(userData);
      
      expect(user.password).not.toBe('Test@123'); // Deve estar hashead
      expect(bcrypt.compare('Test@123', user.password)).toBe(true); // Deve verificar
    });
    
    it('should throw error for existing user', async () => {
      mockRepository.findByUsername.mockResolvedValue({ _id: 'existing' });
      
      await expect(
        authService.register({ username: 'existing', password: 'test' })
      ).rejects.toThrow(ConflictError);
    });
  });
});
```

---

## 📋 ARQUIVETURA DE REFERÊNCIA

### ✅ **Padrões Obrigatórios**
- Template oficial: `/docs/patterns/module-template.md`
- Sistema de erros: `/src/shared/errors/AppError.js`
- Validações: `/src/shared/utils/validation.js`
- CacheManager: `/src/infraestrutura/cache/CacheManager.js`

### ✅ **Exemplos de Referência**
- Módulo Chat: `/docs/modules/chat.md` (padrão ouro)
- Sistema de erros: `/src/shared/middleware/errorHandler.js`
- Validações: `/src/shared/utils/validation.js`

---

## 🚨 REGRAS DE OURO

### ❌ **PROIBIDO**
- NUNCA escrever criptografia no controller
- NUNCA misturar responsabilidades
- NUNCA usar try/catch manual
- NUNCA ignorar validações compartilhadas
- NUNCA violar template oficial

### ✅ **OBRIGATÓRIO**
- SEMPRE usar catchAsync para handlers
- SEMPRE usar AppError para erros
- SEMPRE usar validações compartilhadas
- SEMPRE seguir estrutura DDD
- SEMPRE documentar decisões técnicas

---

## 📊 MÉTRICAS DE SUCESSO

### 🎯 **Qualidade**
- **Controller:** ≤50 linhas
- **Service:** Testes >80%
- **Repository:** Queries otimizadas
- **Coverage:** >70% em services

### 🔒 **Segurança**
- **Zero vulnerabilidades** conhecidas
- **Password policies:** Robustas implementadas
- **Session security:** Implementada
- **Rate limiting:** Configurado

### 🚀 **Performance**
- **Login time:** <500ms
- **Cache hit rate:** >80% (senhas)
- **Memory usage:** Otimizado
- **Database queries:** Índices otimizados

---

## 📋 CRONOGRAMA DE EXECUÇÃO

### 📅 **Dia 1: Análise e Planejamento**
- [ ] Analisar authController.js atual
- [ ] Identificar todas as funções de criptografia
- [ ] Mapear dependências
- [ ] Criar plano detalhado

### 📅 **Dia 2-3: Extração de Lógica**
- [ ] Criar AuthService
- [ ] Mover hashing para service
- [ ] Implementar validações robustas
- [ ] Criar UserRepository

### 📅 **Dia 4-5: Refatoração do Controller**
- [ ] Refatorar authController.js
- [ ] Usar catchAsync
- [ ] Implementar validações compartilhadas
- [ ] Reduzir para ≤50 linhas

### 📅 **Dia 6-7: Testes e Deploy**
- [ ] Criar testes unitários do AuthService
- [ ] Testes de segurança
- [ ] Performance testing
- [ ] Deploy seguro

---

## 🎯 DEFINIÇÃO DE "AUTH CONCLUÍDO"

O módulo Auth será considerado concluído quando:

**Segurança:**
- [ ] Zero vulnerabilidades de segurança
- [ ] Criptografia isolada em service
- [ ] Tokens seguros implementados
- [ ] Session management robusto

**Qualidade:**
- [ ] Controller ≤50 linhas
- [ ] Service testado isoladamente
- [ ] Zero res.status fora do middleware
- [ ] Código documentado

**Performance:**
- [ ] Login <500ms
- [ ] Cache implementado
- [ ] Queries otimizados
- [ ] Memory usage otimizado

---

## 🚀 PRÓXIMO PASSO EXECUTÁVEL

### 📋 **Comando Executar**
```bash
# Criar estrutura do módulo
mkdir -p src/modules/auth/{controllers,services,repositories,routes}

# Mover arquivos existentes
mv src/api/controllers/authController.js src/modules/auth/controllers/
mv src/models/User.model.js src/modules/auth/models/

# Criar arquivos novos
touch src/modules/auth/services/AuthService.js
touch src/modules/auth/repositories/UserRepository.js
touch src/modules/auth/routes/AuthRoutes.js
```

### 📋 **Comando Testar**
```bash
# Criar estrutura de testes
mkdir -p tests/unit/services
touch tests/unit/services/AuthService.test.js

# Executar testes
npm test -- tests/unit/services/AuthService.test.js
```

---

## 📞 ENTREGA DE SUCESSO

### ✅ **Critérios de Conclusão**
- **Segurança:** Vulnerabilidade eliminada
- **Arquitetura:** Padrão DDD implementado
- **Qualidade:** Código limpo e testável
- **Performance:** Otimizado e seguro
- **Documentação:** Completa e permanente

---

**Status:** 🎯 PROMPT CRIADO - PRONTO PARA EXECUÇÃO  
**Prioridade:** P0 - Risco Crítico  
**Timeline:** 5-7 dias  
**Risco:** Vulnerabilidade de segurança aberta  

**Próximo:** EXECUTAR REFATORAÇÃO AUTH (P0)  
**Princípio:** "Não estamos mais escrevendo código. Estamos administrando risco técnico."
