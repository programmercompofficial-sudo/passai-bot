# 🤖 Guia de Instalação — Bot Passaí Visa Gold
## Do zero ao WhatsApp funcionando

---

## 📋 O QUE VOCÊ VAI PRECISAR

- Computador com acesso à internet
- Conta Google ou GitHub (para criar conta no Railway)
- Um número de WhatsApp disponível para testes (com o app instalado no celular)

---

## 🗂️ VISÃO GERAL DOS PASSOS

1. Criar conta no GitHub e subir o código
2. Subir a Evolution API no Railway
3. Subir o Bot no Railway
4. Conectar o WhatsApp
5. Testar tudo!

---

## PASSO 1 — Criar conta no GitHub e subir o código

> GitHub é onde o código fica guardado. O Railway puxa o código de lá automaticamente.

1. Acesse **github.com** e crie uma conta gratuita
2. Após entrar, clique em **"New repository"** (botão verde)
3. Nome do repositório: `passai-bot`
4. Deixe como **Public** e clique em **Create repository**
5. Na próxima tela, clique em **"uploading an existing file"**
6. Arraste os arquivos da pasta `passai-bot` para lá:
   - `src/index.js`
   - `package.json`
   - `.gitignore`
   - `.env.example`
7. Clique em **Commit changes**

✅ Código no GitHub — pronto!

---

## PASSO 2 — Subir a Evolution API no Railway

> A Evolution API é o sistema que conecta o bot ao WhatsApp.

1. Acesse **railway.app** e clique em **"Start a New Project"**
2. Faça login com sua conta Google ou GitHub
3. Clique em **"Deploy from Docker Image"**
4. No campo de imagem, digite: `atendai/evolution-api:latest`
5. Clique em **Deploy**
6. Aguarde o deploy terminar (fica verde quando pronto)
7. Clique no serviço criado → aba **"Settings"** → **"Networking"** → **"Generate Domain"**
8. Copie a URL gerada — ela vai parecer algo assim:
   `https://evolution-api-production-xxxx.up.railway.app`

### Configurar variáveis da Evolution API:
1. Ainda no serviço da Evolution, clique na aba **"Variables"**
2. Adicione essas variáveis (clique em "+ New Variable" para cada uma):

| Variável | Valor |
|---|---|
| `AUTHENTICATION_TYPE` | `apikey` |
| `AUTHENTICATION_API_KEY` | crie uma senha forte, ex: `Passai@2024!` |
| `SERVER_URL` | a URL que você copiou acima |

3. Clique em **Deploy** para aplicar

✅ Evolution API no ar — pronto!

---

## PASSO 3 — Subir o Bot no Railway

1. No Railway, clique em **"New"** → **"GitHub Repo"**
2. Selecione o repositório `passai-bot` que você criou
3. O Railway vai detectar automaticamente que é um projeto Node.js
4. Clique em **Deploy**
5. Após o deploy, gere um domínio: **Settings** → **Networking** → **Generate Domain**
6. Copie a URL do bot, ex: `https://passai-bot-production-xxxx.up.railway.app`

### Configurar variáveis do Bot:
1. Na aba **"Variables"** do serviço do bot, adicione:

| Variável | Valor |
|---|---|
| `EVOLUTION_URL` | URL da Evolution API (passo 2) |
| `EVOLUTION_KEY` | A senha que você criou no passo 2 |
| `INSTANCE_NAME` | `passai` |
| `NUMERO_CORPORATIVO` | `5563992288292` (com DDI+DDD, sem espaços) |

2. Clique em **Deploy** para aplicar

✅ Bot no ar — pronto!

---

## PASSO 4 — Criar instância e conectar o WhatsApp

1. Abra o navegador e acesse a URL da sua Evolution API:
   `https://SUA_EVOLUTION_URL/manager`

2. Faça login com a API Key que você definiu

3. Clique em **"Create Instance"**:
   - Instance Name: `passai`
   - Integration: `WHATSAPP-BAILEYS`
   - Clique em **Create**

4. Após criar, clique na instância **"passai"** → **"Connect"**

5. Um QR Code vai aparecer na tela

6. No celular com o número de teste:
   - Abra o WhatsApp
   - Toque nos 3 pontinhos → **Aparelhos conectados**
   - Toque em **"Conectar um aparelho"**
   - Aponte a câmera para o QR Code

7. O status vai mudar para **"Connected"** ✅

---

## PASSO 5 — Configurar o Webhook

> O webhook é o canal por onde o WhatsApp avisa o bot quando chega uma mensagem.

1. Na Evolution API Manager, clique na instância `passai`
2. Clique em **"Webhook"**
3. No campo URL, cole:
   `https://SUA_URL_DO_BOT/webhook`
4. Ative as opções:
   - ✅ `MESSAGES_UPSERT`
5. Clique em **Save**

✅ Tudo conectado!

---

## PASSO 6 — Testar!

1. Pegue outro celular (ou peça pra alguém)
2. Mande uma mensagem para o número que você conectou
3. O bot deve responder com o menu! 🎉

---

## 📱 COMO O ATENDENTE RESPONDE

Quando o bot encaminhar uma solicitação para o número corporativo `(63) 99228-8292`, o atendente responde com comandos simples:

### Análise de Crédito:
| Resposta | Comando |
|---|---|
| Aprovado | `APROVADO 5563999999999` |
| Negado | `NEGADO 5563999999999` |
| Pendente | `PENDENTE 5563999999999` |

### Agendamento:
| Resposta | Comando |
|---|---|
| Confirmar data | `AGENDADO 5563999999999` |
| Propor outra data | `REAGENDAR 5563999999999` |

### Fatura:
| Resposta | Comando |
|---|---|
| Enviada com sucesso | `FATURA_OK 5563999999999` |
| Erro no envio | `FATURA_ERRO 5563999999999` |

> ⚠️ Substitua `5563999999999` pelo número do cliente que aparece na mensagem recebida.

---

## ❓ PROBLEMAS COMUNS

**Bot não responde:**
- Verifique se o webhook está configurado corretamente
- Verifique se as variáveis de ambiente estão corretas no Railway

**QR Code expirou:**
- Volte no Manager da Evolution e clique em "Connect" novamente

**Erro de CPF inválido:**
- O cliente precisa digitar apenas os 11 números, sem pontos ou traços

---

## 🔄 TROCAR PARA O NÚMERO OFICIAL

Quando terminar os testes e quiser usar o número oficial:

1. No Manager da Evolution, clique na instância `passai`
2. Clique em **"Disconnect"**
3. Clique em **"Connect"** novamente
4. Leia o novo QR Code com o celular do número oficial
5. Pronto! O bot passa a funcionar no número oficial sem mudar nada no código.

---

## 📞 SUPORTE

Qualquer dúvida durante a instalação, é só perguntar! 😊
