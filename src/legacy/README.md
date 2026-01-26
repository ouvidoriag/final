# 🚨 LEGADO PRISMA - ÁREA ISOLADA

## ⚠️ AVISO IMPORTANTE

**Status:** ISOLADO - SERÁ REMOVIDO NA FASE 4  
**Data de Isolamento:** 26/01/2026  
**Previsão Remoção:** Fase 4 do refatoramento  
**Responsável:** Time de Arquitetura

## 📋 O QUE ESTÁ AQUI

### Arquivos Movidos
- **305 menções a Prisma** isoladas
- **Repositórios SQL** migrados para cá
- **Services legados** que dependem de Prisma
- **Configurações antigas** de banco de dados

### Por que foi isolado?
1. **Ambiguidade arquitetural** - MongoDB vs Prisma
2. **Confusão mental** - Time não sabia o que usar
3. **Risco de regressão** - Código morto sendo executado
4. **Dificuldade manutenção** - Dois paradigmas juntos

## 🚫 REGRAS DE USO

### ❌ NÃO FAZER
- [ ] **ADICIONAR NOVAS FUNCIONALIDADES** - Proibido
- [ ] **MODIFICAR ARQUIVOS** - Apenas correções críticas
- [ ] **IMPORTAR EM CÓDIGO NOVO** - Use MongoDB/Mongoose
- [ ] **REFERENCIAR EM DOCUMENTAÇÃO** - Como ativo

### ✅ OBRIGATÓRIO
- [ ] **DOCUMENTAR USO ATIVO** - Se ainda for essencial
- [ ] **CRIAR TICKET DE MIGRAÇÃO** - Para cada dependência
- [ ] **PLANEJAR REMOÇÃO** - Cada arquivo tem data limite
- [ ] **COMUNICAR TIME** - Sobre dependências críticas

## 📂 ESTRUTURA

```
src/legacy/
├── prisma/              # Schema e configurações Prisma
├── repositories/        # Repositórios SQL legados
├── services/           # Services que usam Prisma
└── README.md           # Este arquivo
```

## 🔄 PLANO DE MIGRAÇÃO

### Fase 1: Mapeamento (Atual)
- [x] Isolar todos os arquivos
- [ ] Mapear dependências ativas
- [ ] Documentar funcionalidades críticas

### Fase 2: Substituição (Próximo Sprint)
- [ ] Criar equivalentes MongoDB
- [ ] Migrar services um por um
- [ ] Testar funcionalidades

### Fase 3: Validação (Sprint Seguinte)
- [ ] Testes completos de migração
- [ ] Performance comparativa
- [ ] Validação de negócio

### Fase 4: Remoção (Final)
- [ ] Remover todos os arquivos
- [ ] Limpar dependências
- [ ] Atualizar documentação

## 📊 DEPENDÊNCIAS ATIVAS

### Críticas (Precisam migração urgente)
```javascript
// Lista de arquivos que ainda dependem deste legado
// - src/services/xyz.js: usa UserRepository.prisma
// - src/controllers/abc.js: importa PrismaClient
// Adicionar conforme descoberto
```

### Baixo Risco (Podem esperar)
```javascript
// Funcionalidades não críticas
// - Scripts de relatórios antigos
// - Ferramentas de debug
// Adicionar conforme análise
```

## 🚨 EMERGÊNCIAS

### Se algo quebrar por causa da remoção:
1. **PARAR** - Não continue sem entender
2. **COMUNICAR** - Abrir issue com [URGENT]
3. **RESTAURAR** - Voltar arquivo específico se crítico
4. **DOCUMENTAR** - Registrar o que aconteceu

### Contato de Emergência:
- **Time de Arquitetura:** #refactor-emergencia
- **Tech Lead:** [Nome/Contato]
- **On-call:** [Nome/Contato]

---

**Lembrete:** Este código está em quarentena. Trate como material biológico perigoso - manuseie com cuidado e apenas se absolutamente necessário.

**Última atualização:** 26/01/2026  
**Revisado por:** Sistema de Refatoramento Automático
