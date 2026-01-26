# 🔐 Solução para Credenciais do Google

O arquivo `Acesso_base_tratada.txt` contém o **ID da Planilha**, que é importante, mas para acessar os dados, o servidor precisa da **CHAVE DE PERMISSÃO** (Service Account).

## O Erro
O sistema na VPS está dizendo: `Credenciais do Google não encontradas`.

## Como Resolver

Você precisa encontrar o arquivo JSON de credenciais que você baixou do Google Cloud (geralmente começa com `project-id-...json`).

### Opção A: Se você tem o arquivo JSON
1. Abra o arquivo `.json` no bloco de notas
2. Copie todo o conteúdo
3. Na VPS, edite o `.env`: `nano .env`
4. Crie/Edite a variável `GOOGLE_CREDENTIALS_JSON`:

```env
GOOGLE_CREDENTIALS_JSON='{ "type": "service_account", "project_id": "...", ... }'
```
*(Importante: use aspas simples `'` em volta do JSON para evitar erros com aspas duplas internas)*

### Opção B: Se você NÃO tem o arquivo
Você precisa gerar uma nova chave:
1. Vá no [Google Cloud Console](https://console.cloud.google.com/iam-admin/serviceaccounts)
2. Selecione o projeto da Ouvidoria
3. Crie uma "Service Account" (ou use a existente)
4. Vá em "Chaves" > "Adicionar Chave" > "Criar nova chave" > "JSON"
5. Baixe o arquivo e siga a Opção A
6. **Importante:** Compartilhe a planilha `1SCifd4v8D54qihNbwFW2jhHlpR2YtIZVZo81u4qYhV4` com o email da service account (ex: `ouvidoria@...iam.gserviceaccount.com`)
