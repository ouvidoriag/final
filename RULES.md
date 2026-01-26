# 📋 REGRAS DO SISTEMA - OUVIDORIA GERAL DUQUE DE CAXIAS

## 🚨 STATUS ATUAL: REFACTOR EM ANDAMENTO

**Fase Atual:** 2 - Sistema de Erros Unificado ✅  
**Branch Principal:** `refactor/base`  
**Status:** 🚨 CONGELADO PARA NOVAS FEATURES

---

## 📋 VISÃO GERAL DO SISTEMA

O Sistema Integrado de Ouvidoria & Gestão Inteligente é uma plataforma centralizada para monitoramento, análise e gerenciamento de demandas da Prefeitura de Duque de Caxias - RJ, com foco em Saúde (APS e Especializada), Zeladoria e Serviços Públicos.

### Versão Atual: 3.0.0
### Stack: Node.js + MongoDB Atlas + Google Sheets + AI (Gemini)

---

## 🚀 REGRAS DE DESENVOLVIMENTO ATUALIZADAS

### ❌ PROIBIDO (Durante Refactor)
- [ ] **NOVAS FEATURES** - Proibido até final da Fase 5
- [ ] **NOVOS PADRÕES** - Sem criar novos padrões sem aprovação
- [ ] **LÓGICA FORA PADRÃO** - Toda nova lógica deve seguir estrutura DDD
- [ ] **MODIFICAR LEGADO** - Não alterar arquivos em `/legacy`

### ✅ OBRIGATÓRIO
- [ ] **CORREÇÕES CRÍTICAS** - Apenas bugs em produção
- [ ] **SEGUIR NOVA ESTRUTURA** - Usar sistema de erros unificado
- [ ] **VALIDAÇÕES PADRONIZADAS** - Utilizar utilitários de validação
- [ ] **TESTES** - Adicionar testes para novas correções

### 🏗️ NOVA ESTRUTURA (DDD Pragmático)
```
src/
├── shared/                   # ✅ Utilitários compartilhados
│   ├── errors/              # Sistema de erros unificado
│   ├── middleware/          # Middlewares globais
│   └── utils/               # Funções puras
├── modules/                  # ✅ Módulos de negócio (DDD)
│   ├── chat/                # Exemplo implementado
│   │   ├── controllers/     # HTTP only
│   │   ├── services/        # Regras de negócio
│   │   ├── repositories/    # MongoDB only
│   │   └── routes/          # Express routes
│   └── [outros módulos]     # Demais domínios
├── infrastructure/           # ✅ Infraestrutura
│   └── cache/               # CacheManager unificado
└── legacy/                   # 🚨 Legado isolado
    └── prisma/              # Será removido
```

### 🔄 PADRÃO DE ERROS
```javascript
// ANTES - Manual e inconsistente
try {
  // código
} catch (error) {
  res.status(400).json({ error: 'Dados inválidos' });
}

// DEPOIS - Unificado e automático
import { catchAsync } from '../shared/middleware/errorHandler.js';
import { ValidationError } from '../shared/errors/AppError.js';

export const myFunction = catchAsync(async (req, res) => {
  if (!req.body.field) {
    throw new ValidationError('Campo obrigatório');
  }
  // código...
});
```

### 📊 MÉTRICAS DE QUALIDADE
- **Cobertura de Testes:** Mínimo 60%
- **Complexidade:** Reduzir 20% por fase
- **Performance API:** < 600ms
- **Zero Regressões:** Obrigatório

---

## 🗄️ MODELOS DE DADOS (MONGOOSE)

### 1. **Record** (Demandas Principais)
- **Finalidade**: Armazena todas as demandas da ouvidoria (saúde, zeladoria, etc.)
- **Campos Principais**:
  - `protocolo`: Número único de protocolo
  - `dataAbertura`: Data de criação da demanda
  - `status`: Status atual (Pendente, Em Andamento, Concluído, etc.)
  - `secretaria`: Secretaria responsável
  - `assunto`: Descrição do assunto
  - `bairro`: Localização geográfica
  - `distrito`: Distrito administrativo
  - `prioridade`: Nível de prioridade
  - `tipo`: Tipo de demanda (Reclamação, Solicitação, Elogio, etc.)
- **Regras**:
  - Protocolo único obrigatório
  - Validação automática de status
  - Indexação por data e bairro para performance

### 2. **Zeladoria** (Demandas de Zeladoria)
- **Finalidade**: Gerencia especificamente demandas de serviços urbanos
- **Campos Principais**:
  - `numeroChamado`: Número do chamado interno
  - `tipoServico`: Tipo de serviço (Limpeza, Iluminação, etc.)
  - `logradouro`: Endereço detalhado
  - `situacao`: Situação atual
  - `dataSolicitacao`: Data da solicitação
  - `dataConclusao`: Data de conclusão (se aplicável)
- **Regras**:
  - Integração com sistema de chamados existente
  - Cálculo automático de SLA
  - Geolocalização obrigatória

### 3. **Esic** (E-SIC)
- **Finalidade**: Controle de pedidos de informação via Lei de Acesso à Informação
- **Campos Principais**:
  - `numeroProtocolo`: Protocolo E-SIC
  - `dataPedido`: Data do pedido
  - `solicitante`: Informações do solicitante
  - `descricao`: Descrição detalhada do pedido
  - `resposta`: Resposta fornecida
  - `prazoResposta`: Prazo legal para resposta
- **Regras**:
  - Prazo legal de 20 dias corridos
  - Controle automático de prazos
  - Notificações de vencimento

### 4. **ChatMessage** (Chat com IA)
- **Finalidade**: Histórico de conversas com assistente IA (Gemini)
- **Campos Principais**:
  - `sessionId`: ID da sessão de chat
  - `message`: Mensagem do usuário
  - `response`: Resposta da IA
  - `timestamp`: Data/hora da mensagem
  - `context`: Contexto da conversa
- **Regras**:
  - Sessões expiram em 24h
  - Limite de 100 mensagens por sessão
  - Rate limiting aplicado

### 5. **User** (Usuários do Sistema)
- **Finalidade**: Gestão de acesso ao dashboard
- **Campos Principais**:
  - `username`: Nome de usuário único
  - `email`: Email para notificações
  - `role`: Papel (admin, operator, viewer)
  - `permissions`: Permissões específicas
  - `lastLogin`: Último acesso
- **Regras**:
  - Senha criptografada com bcrypt
  - Sessão persistente via MongoDB
  - Rate limiting no login

### 6. **AggregationCache**
- **Finalidade**: Cache de consultas complexas para performance
- **Campos Principais**:
  - `key`: Chave única do cache
  - `data`: Dados cacheados
  - `expiresAt`: Data de expiração
  - `query`: Query original (para debugging)
- **Regras**:
  - TTL padrão de 5 minutos
  - Limite de 10MB por entrada
  - Limpeza automática de expirados

### 7. **NotificacaoEmail**
- **Finalidade**: Controle de notificações por email
- **Campos Principais**:
  - `destinatario`: Email do destinatário
  - `assunto`: Assunto do email
  - `conteudo`: Corpo do email
  - `status`: Status (Pendente, Enviado, Falha)
  - `dataEnvio`: Data de envio
- **Regras**:
  - Rate limiting de 10 emails/minuto
  - Retry automático em caso de falha
  - Template HTML padrão

### 8. **SecretariaInfo**
- **Finalidade**: Informações cadastrais das secretarias
- **Campos Principais**:
  - `nome`: Nome da secretaria
  - `responsavel`: Responsável principal
  - `email`: Email de contato
  - `telefone`: Telefone de contato
  - `horarioFuncionamento`: Horário de atendimento
- **Regras**:
  - Uma entrada por secretaria
  - Validação de formato de email
  - Campos obrigatórios: nome e email

### 9. **SavedFilter**
- **Finalidade**: Filtros salvos pelos usuários
- **Campos Principais**:
  - `userId`: ID do usuário dono
  - `name`: Nome do filtro
  - `filters`: Configurações do filtro (JSON)
  - `isPublic`: Se é público para outros usuários
  - `usageCount`: Contador de utilizações
- **Regras**:
  - Máximo 20 filtros por usuário
  - Nomes únicos por usuário
  - Herança de filtros públicos

---

## 🔄 PIPELINE DE DADOS

### 1. **Ingestão Google Sheets**
- **Fonte**: Planilha "Tratada" no Google Drive
- **Frequência**: Sincronização manual ou agendada (cada 6 horas)
- **Processo**:
  1. Autenticação via Service Account
  2. Leitura da planilha via Google Sheets API
  3. Validação e limpeza dos dados
  4. Upsert no MongoDB (evita duplicatas)

### 2. **Processamento de Dados**
- **Normalização**:
  - Padronização de nomes de bairros
  - Correção de secretarias
  - Validação de status
  - Enriquecimento geográfico

### 3. **Cache Strategy**
- **Níveis**:
  - **Memória**: Node-cache (rápido, volátil)
  - **Disco**: Arquivos JSON (persistente)
  - **Banco**: AggregationCache (compartilhado)
- **TTLs**:
  - Dashboard principal: 5 minutos
  - Listas simples: 30 minutos
  - Relatórios complexos: 15 minutos

---

## 🛡️ REGRAS DE SEGURANÇA

### 1. **Autenticação**
- **Método**: Session-based com MongoDB Store
- **Duração**: 24 horas (renovável)
- **Rate Limiting**: 5 tentativas por minuto
- **Proteção**: bcrypt para senhas, JWT para tokens

### 2. **Autorização**
- **Roles**:
  - `admin`: Acesso total
  - `operator`: Operações básicas
  - `viewer`: Apenas leitura
- **Permissões Granulares**: Por módulo específico

### 3. **Rate Limiting**
- **Global**: 1000 requisições/hora por IP
- **API**: 100 requisições/minuto
- **Chat**: 20 mensagens/minuto
- **Login**: 5 tentativas/minuto

### 4. **Validação de Input**
- **Sanitização**: XSS e SQL Injection prevention
- **Validação**: Joi schemas para todos os endpoints
- **CORS**: Configurado para domínios específicos

---

## 📊 REGRAS DE NEGÓCIO

### 1. **SLA (Service Level Agreement)**
- **Saúde**: 48 horas para demandas urgentes
- **Zeladoria**: 72 horas para serviços padrão
- **E-SIC**: 20 dias corridos (legal)
- **Geral**: 24 horas para primeira resposta

### 2. **Priorização**
- **Alta**: Risco de vida, segurança pública
- **Média**: Serviços essenciais interrompidos
- **Baixa**: Melhorias, solicitações gerais

### 3. **Classificação**
- **Tipos**: Reclamação, Solicitação, Elogio, Sugestão, Denúncia
- **Subtipos**: Específicos por secretaria
- **Categorias**: Hierárquicas para relatórios

### 4. **Distribuição**
- **Regra Automática**: Por bairro/distrito
- **Regra Manual**: Por complexidade ou especificidade
- **Escalamento**: Automático após 48h sem resolução

---

## 🤖 REGRAS DE IA (GEMINI)

### 1. **Contexto do Chat**
- **Base de Conhecimento**: Dados do sistema + documentos
- **Memória**: Contexto das últimas 10 mensagens
- **Personalidade**: Profissional, útil, conciso

### 2. **Capacidades**
- **Análise de Dados**: Geração de insights
- **Classificação**: Automática de demandas
- **Sugestões**: Melhores práticas
- **Tradução**: Português padrão

### 3. **Limitações**
- **Sem Acesso**: Dados pessoais sensíveis
- **Sem Decisões**: Finais requerem aprovação humana
- **Sem Modificação**: Direta no banco de dados

### 4. **Rate Limiting**
- **API Keys**: 4 chaves em rotação
- **Limite**: 60 requisições/minuto
- **Fallback**: Mensagem padrão em caso de falha

---

## 🔧 REGRAS TÉCNICAS

### 1. **Performance**
- **Timeout**: 30 segundos para API calls
- **Paginação**: Máximo 100 registros por página
- **Índices**: Obrigatórios em campos de busca
- **Aggregations**: Otimizadas com pipeline stages

### 2. **Monitoramento**
- **Health Check**: Endpoint `/health` a cada minuto
- **Logs**: Winston com níveis (error, warn, info, debug)
- **Métricas**: Tempo de resposta, taxa de erro, uso de memória

### 3. **Backup**
- **Banco**: Backup diário automático (MongoDB Atlas)
- **Arquivos**: Backup semanal de arquivos estáticos
- **Logs**: Retenção de 30 dias

### 4. **Deploy**
- **Ambientes**: Development, Staging, Production
- **CI/CD**: Scripts automatizados em `scripts/deploy/`
- **Rollback**: Automático em caso de falha crítica

---

## 📧 REGRAS DE NOTIFICAÇÃO

### 1. **Email**
- **Remetente**: ouvidoria@duquedecaxias.rj.gov.br
- **Rate Limit**: 10 emails/minuto
- **Templates**: HTML responsivo padrão
- **Retry**: 3 tentativas com intervalo de 5 minutos

### 2. **Tipos de Notificação**
- **Novas Demandas**: Para secretarias responsáveis
- **Vencimento**: 48h antes do prazo
- **SLA**: Quando 80% do tempo é consumido
- **Sistema**: Manutenção, atualizações

### 3. **Destinatários**
- **Automático**: Baseado em regras de distribuição
- **Manual**: Por ação do usuário
- **Grupos**: Por secretaria ou função

---

## 🔄 REGRAS DE SINCRONIZAÇÃO

### 1. **Google Sheets → MongoDB**
- **Frequência**: Manual ou agendada (6h)
- **Conflitos**: MongoDB prevalece (dados mais recentes)
- **Validação**: Obrigatória antes do upsert
- **Log**: Registro de todas as alterações

### 2. **Change Streams**
- **Ativo**: Apenas em produção com VPC
- **Função**: Cache invalidation automático
- **Fallback**: Polling a cada 30 segundos

### 3. **Integridade**
- **Checksum**: Validação de dados transferidos
- **Rollback**: Automático em caso de falha
- **Notificação**: Email em caso de erro

---

## 📋 REGRAS DE RELATÓRIOS

### 1. **Dashboard Principal**
- **Atualização**: Tempo real (cache 5min)
- **KPIs**: Demandas abertas, em andamento, concluídas
- **Gráficos**: Por secretaria, bairro, tipo, status
- **Filtros**: Data, secretaria, bairro, status

### 2. **Relatórios Específicos**
- **SLA**: Cumprimento de prazos
- **Tendência**: Evolução mensal
- **Distribuição**: Por distrito/bairro
- **Produtividade**: Por usuário/equipe

### 3. **Exportação**
- **Formatos**: Excel, PDF, CSV
- **Limites**: Máximo 10.000 registros
- **Agendamento**: Relatórios periódicos automáticos

---

## 🚨 REGRAS DE ERRO E RECUPERAÇÃO

### 1. **Tratamento de Erros**
- **Logging**: Detalhado com stack trace
- **Notificação**: Email para admin em erros críticos
- **Fallback**: Funcionalidade reduzida vs. sistema fora
- **Retry**: Exponencial backoff para APIs externas

### 2. **Códigos de Erro**
- **400**: Bad Request (validação)
- **401**: Não autorizado (autenticação)
- **403**: Proibido (permissão)
- **404**: Não encontrado
- **429**: Rate limit exceeded
- **500**: Erro interno do servidor
- **503**: Serviço indisponível

### 3. **Recuperação**
- **Banco**: Conexão automática com retry
- **Cache**: Reconstrução automática
- **Sessões**: Persistência em MongoDB
- **APIs**: Circuit breaker pattern

---

## 📝 REGRAS DE DESENVOLVIMENTO

### 1. **Código**
- **Padrão**: ES6+ modules
- **Linting**: Configuração padrão do projeto
- **Testes**: Vitest para unitários, Puppeteer para E2E
- **Documentação**: JSDoc obrigatório em funções públicas

### 2. **Git**
- **Branches**: main, develop, feature/*, hotfix/*
- **Commits**: Conventional Commits
- **PR**: Code review obrigatório
- **Deploy**: Apenas da branch main

### 3. **Ambiente**
- **Local**: Docker Compose para dependências
- **Development**: Hot reload com nodemon
- **Testing**: Database isolado para testes
- **Production**: PM2 cluster mode

---

## 🔐 REGRAS DE COMPLIANCE

### 1. **LGPD**
- **Dados Pessoais**: Criptografia obrigatória
- **Consentimento**: Explícito e registrável
- **Retenção**: Máximo 5 anos (salvo obrigação legal)
- **Eliminação**: Secure delete de dados pessoais

### 2. **Lei de Acesso à Informação**
- **Prazos**: 20 dias corridos para resposta
- **Prorrogação**: Máximo 10 dias (justificado)
- **Negativa**: Deve ser fundamentada
- **Divulgação**: Proativa de informações de interesse geral

### 3. **Auditoria**
- **Log Completo**: Todas as ações registradas
- **Imutabilidade**: Logs não podem ser alterados
- **Retenção**: Mínimo 2 anos
- **Acesso**: Restrito a administradores

---

## 📊 MÉTRICAS E KPIs

### 1. **Operacionais**
- **Tempo de Resposta**: < 2 segundos (API)
- **Uptime**: > 99.5%
- **Taxa de Erro**: < 1%
- **Throughput**: 1000 requisições/minuto

### 2. **Negócio**
- **SLA Compliance**: > 85%
- **Satisfação**: Pesquisa periódica
- **Produtividade**: Demandas/usuário/dia
- **Resolução**: Taxa de conclusão

### 3. **Sistema**
- **Memória**: < 80% de uso
- **CPU**: < 70% de uso
- **Disco**: < 90% de uso
- **Conexões**: < 80% do pool

---

## 🔄 CICLO DE VIDA DAS DEMANDAS

### 1. **Abertura**
- **Fonte**: Portal, telefone, presencial, email
- **Cadastro**: Automático com protocolo
- **Classificação**: IA + validação humana
- **Distribuição**: Automática por regras

### 2. **Andamento**
- **Atualizações**: Obrigatórias a cada 48h
- **Escalonamento**: Automático por SLA
- **Comunicação**: Notificações automáticas
- **Supervisão**: Dashboard em tempo real

### 3. **Conclusão**
- **Validação**: Confirmação do solicitante
- **Avaliação**: Pesquisa de satisfação
- **Arquivamento**: Após 30 dias
- **Análise**: Métricas de melhoria

---

## 📱 REGRAS DE INTERFACE

### 1. **Dashboard**
- **Layout**: Responsivo (mobile-first)
- **Cores**: Padrão da prefeitura
- **Acessibilidade**: WCAG 2.1 AA
- **Performance**: < 3 segundos para carregar

### 2. **Formulários**
- **Validação**: Tempo real
- **Autocomplete**: Para campos padrão
- **Save**: Automático a cada 30 segundos
- **Help**: Tooltips explicativos

### 3. **Relatórios**
- **Filtros**: Multi-seleção
- **Exportação**: Múltiplos formatos
- **Visualização**: Gráficos interativos
- **Impressão**: Otimizado para A4

---

## 🚀 REGRAS DE ESCALABILIDADE

### 1. **Horizontal**
- **Load Balancer**: Nginx
- **Cluster**: PM2 com múltiplos workers
- **Database**: Sharding se necessário
- **Cache**: Redis cluster

### 2. **Vertical**
- **CPU**: Scale-up automático
- **Memória**: Hot-add se disponível
- **Storage**: Auto-expansão
- **Network**: Bandwidth sob demanda

### 3. **Contingência**
- **Failover**: Automático para standby
- **DR Site**: Backup geográfico
- **RTO**: < 4 horas
- **RPO**: < 1 hora

---

## 📚 GLOSSÁRIO

- **APS**: Atenção Primária à Saúde
- **SLA**: Service Level Agreement
- **KPI**: Key Performance Indicator
- **LGPD**: Lei Geral de Proteção de Dados
- **E-SIC**: Sistema Eletrônico do Serviço de Informação ao Cidadão
- **VPS**: Virtual Private Server
- **API**: Application Programming Interface
- **TTL**: Time To Live
- **CI/CD**: Continuous Integration/Continuous Deployment

---

## 🔄 ATUALIZAÇÕES E MANUTENÇÃO

### 1. **Frequência**
- **Patches**: Conforme necessário (críticos)
- **Updates**: Mensais (segurança)
- **Releases**: Trimestrais (novas funcionalidades)
- **Refactoring**: Anual (técnica)

### 2. **Processo**
- **Teste**: Obrigatório em ambiente staging
- **Backup**: Antes de qualquer alteração
- **Rollback**: Plano de reversão pronto
- **Comunicação**: Avisos com 48h de antecedência

### 3. **Documentação**
- **Atualização**: Sempre que houver mudança
- **Versão**: Controle com semântica
- **Acesso**: Pública para equipe técnica
- **Treinamento**: Obrigatório para novas funcionalidades

---

**Última Atualização**: 26/01/2026  
**Versão**: 3.0.0  
**Responsável**: Ouvidoria Geral - PMDC  
**Arquitetura**: CÉREBRO X-3
