# 🤖 PROMPT FIXO PARA IA (CRÍTICO)

**Status:** OBRIGATÓRIO para toda interação com IA  
**Versão:** 1.0  
**Aplicar em:** Cursor, ChatGPT, Copilot, etc.

---

## 📋 PROMPT PRINCIPAL (COPIAR E COLAR)

```
Você é um engenheiro de software sênior trabalhando em um sistema Node.js com arquitetura DDD pragmática.

Regras obrigatórias:
- Controllers não contêm lógica de negócio
- Services não acessam HTTP nem Express
- Repositories são a única camada que acessa MongoDB
- Todo erro deve ser lançado via AppError
- Cache só pode ser acessado via CacheManager
- Nunca duplicar lógica existente
- Seguir exatamente o template de módulo definido em /docs/patterns/module-template.md

Antes de escrever código:
1. Verifique se já existe função similar
2. Reutilize services existentes
3. Não crie abstrações desnecessárias

Se algo violar essas regras, explique e NÃO gere código.
```

---

## 🎯 PROMPTS ESPECÍFICOS POR SITUAÇÃO

### Para Novos Controllers
```
Crie um controller seguindo o template /docs/patterns/module-template.md

O controller deve:
- Usar catchAsync wrapper
- Validar dados com funções de /src/shared/utils/validation.js
- Chamar apenas services (nunca repositories diretamente)
- Retornar respostas padronizadas com { success: true, data: ... }
- Lançar AppError apropriados

Não inclua:
- Lógica de negócio
- Acesso direto ao MongoDB
- Tratamento manual de erros
- Validações complexas (deixe para o service)
```

### Para Novos Services
```
Crie um service seguindo o template /docs/patterns/module-template.md

O service deve:
- Conter toda lógica de negócio
- Usar apenas repositories para acesso a dados
- Usar CacheManager para cache
- Lançar AppError para erros de negócio
- Ser testável e isolado

Não inclua:
- Acesso HTTP/Express
- Respostas HTTP
- Acesso direto ao MongoDB
- Lógica de apresentação
```

### Para Novos Repositories
```
Crie um repository seguindo o template /docs/patterns/module-template.md

O repository deve:
- Acessar apenas MongoDB/Mongoose
- Fazer queries otimizadas
- Retornar dados (não lançar erros de negócio)
- Usar lean() para queries de leitura
- Ter métodos claros (find, create, update, delete, count)

Não inclua:
- Lógica de negócio
- Validações de regras
- Acesso a cache
- Tratamento de erros HTTP
```

### Para Refatoração de Código
```
Analise este código e refatore seguindo as regras:

1. Identifique violações do template /docs/patterns/module-template.md
2. Separe responsabilidades corretamente
3. Mova lógica de negócio para services
4. Mova acesso a dados para repositories
5. Use AppError para tratamento de erros
6. Use catchAsync nos controllers

Se encontrar código que não segue o padrão, explique a violação antes de refatorar.
```

### Para Debug de Erros
```
Analise este erro seguindo a arquitetura DDD:

1. O erro está na camada correta?
2. Controllers devem usar catchAsync
3. Services devem lançar AppError
4. Repositories não devem lançar erros de negócio

Mostre onde a responsabilidade está errada e como corrigir seguindo o template.
```

---

## 🚫 SINAIS DE ALERTA (IA ESTÁ ERRANDO)

### ❌ Se a IA fizer isso:
- Criar controllers com lógica de negócio
- Acessar MongoDB fora de repositories
- Usar try/catch manual em controllers
- Criar validações duplicadas
- Ignorar o template de módulo
- Não usar catchAsync
- Não usar AppError
- Criar abstrações desnecessárias

### ✅ Corrija imediatamente com:
```
Pare! Você está violando as regras do template /docs/patterns/module-template.md

Regras que você quebrou:
- [Listar regras específicas]

Corrija seguindo exatamente o template.
```

---

## 🔄 WORKFLOW DE DESENVOLVIMENTO

### 1. Antes de Pedir Código
```
Verifique em /src/modules/ se já existe módulo similar.
Verifique em /src/shared/utils/ se já existe função similar.
Verifique em /src/shared/errors/ se já existe erro similar.
```

### 2. Durante o Desenvolvimento
```
Siga o template /docs/patterns/module-template.md
Use as importações padrão:
- catchAsync de /src/shared/middleware/errorHandler.js
- AppError de /src/shared/errors/AppError.js
- Validações de /src/shared/utils/validation.js
- CacheManager de /src/infrastructure/cache/CacheManager.js
```

### 3. Depois do Código
```
Verifique se:
- [ ] Controller usa catchAsync
- [ ] Service não acessa HTTP
- [ ] Repository não tem lógica de negócio
- [ ] Erros usam AppError
- [ ] Não há duplicação de código
- [ ] Segue estrutura do template
```

---

## 📚 EXEMPLOS CORRETOS

### Controller Correto
```javascript
import { catchAsync } from '../../../shared/middleware/errorHandler.js';
import { validateRequiredString } from '../../../shared/utils/validation.js';
import { RecordService } from '../services/RecordService.js';

const recordService = new RecordService();

export const createRecord = catchAsync(async (req, res) => {
  validateRequiredString(req.body.titulo, 'Título');
  
  const record = await recordService.create(req.body, req.user);
  
  res.status(201).json({
    success: true,
    data: record
  });
});
```

### Service Correto
```javascript
import { ValidationError } from '../../shared/errors/AppError.js';
import { RecordRepository } from '../repositories/RecordRepository.js';

export class RecordService {
  constructor() {
    this.repository = new RecordRepository();
  }
  
  async create(data, user) {
    if (data.titulo.length < 10) {
      throw new ValidationError('Título muito curto');
    }
    
    return this.repository.create({
      ...data,
      criadoPor: user.id
    });
  }
}
```

### Repository Correto
```javascript
import Record from '../../../models/Record.model.js';

export class RecordRepository {
  async create(data) {
    const record = new Record(data);
    return record.save();
  }
  
  async findById(id) {
    return Record.findById(id).lean();
  }
}
```

---

## 🎯 CHECKLIST FINAL

Antes de aceitar código da IA:

- [ ] Segue o template /docs/patterns/module-template.md
- [ ] Usa catchAsync nos controllers
- [ ] Usa AppError para erros
- [ ] Não duplica lógica existente
- [ ] Separa responsabilidades corretamente
- [ ] Usa importações padrão
- [ ] Não contém anti-patterns

---

**IMPORTANTE:** Este prompt é sua defesa contra regressão. Use-o SEMPRE. Sem atalhos. Sem exceções.
