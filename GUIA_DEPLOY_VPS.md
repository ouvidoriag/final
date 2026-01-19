# 🚀 Guia de Deploy na VPS

Siga estes passos exatos no terminal da sua VPS (máquina virtual) para colocar o sistema no ar.

## 1. Instalação e Build

```bash
# Entrar na pasta do projeto (caso não esteja)
cd /caminho/para/pasta/do/projeto

# 1. Instalar dependências (incluindo devDependencies para o build)
npm install

# 2. Compilar o sistema (TypeScript + CSS Tailwind v3)
npm run build

# O comando acima vai executar:
# - npm run build:ts (Compila TypeScript)
# - npm run build:css (Compila CSS Tailwind)
```

## 2. Configuração

Certifique-se de que o arquivo `.env` existe e está configurado corretamente.

```bash
# Criar ou editar arquivo .env
nano .env
```

**Variáveis Obrigatórias:**
```env
PORT=3000
NODE_ENV=production
MONGODB_ATLAS_URL=mongodb+srv://...
DATABASE_URL=mongodb+srv://...
```

## 3. Iniciar em Produção

```bash
# Iniciar o sistema usando o script automatizado
npm run production:start
```

Este comando irá:
1. Validar se tudo está correto
2. Parar qualquer instância anterior
3. Iniciar o sistema com PM2 (Gerenciador de Processos)
4. Configurar reinício automático
5. Mostrar logs e status

---

## 🛠️ Comandos Úteis de Manutenção

| Ação | Comando |
|------|---------|
| **Ver Logs** | `npm run production:logs` |
| **Monitorar** | `npm run production:monit` |
| **Reiniciar** | `npm run production:restart` |
| **Parar** | `npm run production:stop` |
| **Status** | `pm2 status` |

---

**Nota:** Se você modificar o código futuramente:
1. `git pull`
2. `npm install` (se mudou dependências)
3. `npm run build` (SEMPRE necessário após alterações)
4. `npm run production:restart`
