const express = require("express");
const axios = require("axios");
const app = express();
app.use(express.json());

// ─── CONFIGURAÇÕES ─────────────────────────────────────────────
const EVOLUTION_URL = process.env.EVOLUTION_URL;       // URL da sua Evolution API no Railway
const EVOLUTION_KEY = process.env.EVOLUTION_KEY;       // API Key da Evolution
const INSTANCE_NAME = process.env.INSTANCE_NAME;       // Nome da instância (ex: "passai")
const NUMERO_CORPORATIVO = process.env.NUMERO_CORPORATIVO; // Ex: "5563992288292"

// ─── ESTADO DOS CLIENTES ───────────────────────────────────────
// Guarda o estado de cada conversa em memória
const sessoes = {};

function getSessao(numero) {
  if (!sessoes[numero]) {
    sessoes[numero] = {
      step: "menu",
      nome: "",
      primeiroNome: "",
      cpf: "",
      celular: "",
      motivoAg: "",
      dataAg: "",
      tipoAg: "",
    };
  }
  return sessoes[numero];
}

// ─── ENVIAR MENSAGEM ───────────────────────────────────────────
async function enviarMensagem(numero, texto) {
  try {
    await axios.post(
      `${EVOLUTION_URL}/message/sendText/${INSTANCE_NAME}`,
      {
        number: numero,
        text: texto,
      },
      {
        headers: {
          apikey: EVOLUTION_KEY,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (err) {
    console.error("Erro ao enviar mensagem:", err.message);
  }
}

// ─── HELPERS ───────────────────────────────────────────────────
function formatCPF(c) {
  return c.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}
function formatCel(n) {
  n = n.replace(/\D/g, "");
  return n.length === 11
    ? `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`
    : `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
}
function extrairPrimeiro(n) {
  return n.trim().split(" ")[0];
}
function norm(s) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// ─── HORÁRIOS ──────────────────────────────────────────────────
const HORARIO_GERAL =
  "🕙 Horário de atendimento Passaí:\n*Segunda a sábado, das 10h às 20h*";
const HORARIO_MENSALIDADE =
  "🏦 Horário de atendimento (bancário Itaú):\n*Segunda a sexta, das 11h às 16h*";
const AVISO_FATURA_PROBLEMA =
  "⚠️ *Não recebeu a fatura ou teve algum problema?*\nVocê pode:\n📍 Comparecer à loja no horário de funcionamento\n" +
  HORARIO_GERAL +
  "\n📞 Ou ligar para: *(63) 99228-8292*";

// ─── MENU PRINCIPAL ────────────────────────────────────────────
async function enviarMenu(numero, sessao) {
  sessao.step = "menu";
  const saudacao = sessao.primeiroNome
    ? `O que mais posso fazer por você, *${sessao.primeiroNome}*? 😊`
    : "Olá! Seja bem-vindo ao atendimento do *Cartão Passaí Visa Gold*. 😊";

  await enviarMensagem(
    numero,
    `${saudacao}\n\nComo posso te ajudar hoje?\n\n` +
      `1️⃣ - Dúvidas sobre o cartão\n` +
      `2️⃣ - Análise de crédito (CPF)\n` +
      `3️⃣ - Agendar atendimento\n` +
      `4️⃣ - Segunda via de fatura\n\n` +
      `_Digite o número da opção desejada._`
  );
}

// ─── NOTIFICAR ATENDENTE ───────────────────────────────────────
async function notificarAtendente(mensagem) {
  await enviarMensagem(NUMERO_CORPORATIVO, mensagem);
}

// ─── BASE DE CONHECIMENTO (FAQ) ────────────────────────────────
const FAQ = [
  {
    chaves: ["como funciona", "o que e esse cartao", "o que é esse cartão", "me explica", "pra que serve"],
    resposta: (n) =>
      `${n ? `Claro, *${n}*! ` : ""}O *Cartão Passaí Visa Gold* é um cartão de crédito do *Banco Itaú* feito para compras no Assaí Atacadista. 🛒\n\n` +
      `✅ *Como funciona:*\n• *Visa Gold*, aceito em qualquer lugar\n• Descontos e parcelamentos maiores no Assaí\n• Válido em *todos os Assaí do Brasil*\n• Feito *na hora* via consulta de CPF\n• Você já sai usando no *mesmo dia*! 🎉`,
  },
  {
    chaves: ["quanto tempo", "demora", "na hora", "mesmo dia", "quando fica pronto"],
    resposta: (n) =>
      `${n ? `Boa notícia, *${n}*! ` : "Boa notícia! "}O Cartão Passaí é feito *na hora e na loja*! 🎉\nVocê sai com o cartão no mesmo dia e já pode usar imediatamente.`,
  },
  {
    chaves: ["mensalidade", "anuidade", "taxa", "cobranca", "cobrança"],
    resposta: (n) =>
      `${n ? `*${n}*, o ` : "O "}Cartão Passaí Visa Gold tem *mensalidade de R$ 19,90*.\n\nClientes com uso frequente por no mínimo *3 meses* têm direito à *redução ou até isenção*! Quer agendar uma conversa sobre isso? 😊`,
  },
  {
    chaves: ["app", "aplicativo", "itau", "itaú", "gerenciar", "acompanhar"],
    resposta: (n) =>
      `${n ? `${n}, v` : "V"}ocê gerencia tudo pelo *app do Banco Itaú*! 📱\n\n• Fatura\n• Limite\n• Vencimento\n• Histórico de compras\n\nGratuito para Android e iOS. 😊`,
  },
  {
    chaves: ["fatura", "segunda via", "boleto", "como pagar"],
    resposta: (n) =>
      `${n ? `${n}, v` : "V"}ocê tem *3 formas de acessar sua fatura*:\n\n📱 *App Itaú* — pelo celular\n🏪 *Na loja Assaí* — retire e pague no caixa\n📲 *WhatsApp* — posso solicitar agora pelo MOVA+\n\nQuer solicitar?`,
  },
  {
    chaves: ["parcel", "vezes sem juros", "mercearia"],
    resposta: (n) =>
      `${n ? `${n}, o ` : "O "}Cartão Passaí tem ótimas condições dentro do Assaí:\n\n🛒 Mercearia → 3x sem juros\n🔌 Eletroportáteis → 4x sem juros\n📺 TVs → 10x sem juros\n🏠 Eletrodomésticos → 10x sem juros\n🚗 Pneus → 10x sem juros\n\nE ainda compras no *preço de atacado da 1ª unidade*! 🎉`,
  },
  {
    chaves: ["tv", "televisão", "televisao"],
    resposta: (n) => `TVs no Assaí em até *10x sem juros*${n ? `, ${n}` : ""}! 📺`,
  },
  {
    chaves: ["eletrodomestico", "geladeira", "fogao", "maquina de lavar"],
    resposta: (n) => `Eletrodomésticos em até *10x sem juros*${n ? `, ${n}` : ""}! 🏠`,
  },
  {
    chaves: ["eletroportatil", "liquidificador", "ventilador", "fritadeira", "airfryer"],
    resposta: (n) => `Eletroportáteis em até *4x sem juros*${n ? `, ${n}` : ""}! 🔌`,
  },
  {
    chaves: ["pneu"],
    resposta: (n) => `${n ? `${n}, p` : "P"}neus em até *10x sem juros* no Assaí! 🚗`,
  },
  {
    chaves: ["outras lojas", "brasil", "outro estado", "outra cidade", "todas as lojas"],
    resposta: (n) =>
      `Sim${n ? `, *${n}*` : ""}! O Cartão Passaí é válido em *todas as lojas Assaí do Brasil*! 🇧🇷`,
  },
  {
    chaves: ["dasa", "exame", "laboratorio", "vacina", "saude"],
    resposta: (n) =>
      `${n ? `${n}, v` : "V"}ocê tem *descontos em exames e vacinas* em todas as marcas da *Rede Dasa*! 😊`,
  },
  {
    chaves: ["adicional", "dependente", "familiar"],
    resposta: (n) =>
      `${n ? `${n}, v` : "V"}ocê pode ter até *2 cartões adicionais* com os mesmos benefícios do titular! 👨‍👩‍👧`,
  },
  {
    chaves: ["vai de visa", "vantagem visa", "visa gold"],
    resposta: (n) =>
      `Como *Visa Gold*${n ? `, ${n}` : ""}, você tem todas as vantagens do programa *Vai de Visa*! 💳`,
  },
  {
    chaves: ["online", "compra online", "e-commerce"],
    resposta: (n) =>
      `Sim${n ? `, ${n}` : ""}! Total *liberdade para compras online* em qualquer site que aceite Visa! 😊`,
  },
  {
    chaves: ["aceito", "onde usar", "estabelecimento", "fora do assai"],
    resposta: (n) =>
      `O Cartão Passaí é *Visa Gold*${n ? `, ${n}` : ""}, aceito em *qualquer estabelecimento* que aceite Visa no Brasil e exterior. 🌎`,
  },
  {
    chaves: ["beneficio", "benefício", "vantagem", "o que tem", "quais sao"],
    resposta: (n) =>
      `${n ? `Boa pergunta, *${n}*! ` : ""}Confira tudo do Cartão Passaí Visa Gold:\n\n` +
      `🏪 *Dentro do Assaí:*\n• Atacado da 1ª unidade\n• Mercearia 3x • Eletroportáteis 4x\n• TVs/Eletrodomésticos/Pneus 10x sem juros\n\n` +
      `🌎 *Fora do Assaí:*\n• Visa Gold aceito em qualquer lugar\n• Descontos parceiros Itaú\n• Compras online\n• Rede Dasa (exames e vacinas)\n• 2 cartões adicionais\n• Vai de Visa\n\n` +
      `✨ Feito na hora • Use no mesmo dia • Todos os Assaí do Brasil 🇧🇷`,
  },
  {
    chaves: ["limite", "aumento de limite"],
    resposta: (n) =>
      `O limite varia por perfil${n ? `, ${n}` : ""}. Para aumento, acesse o *app Itaú* ou ligue *4004-4828*.`,
  },
  {
    chaves: ["vencimento", "data de vencimento"],
    resposta: (n) =>
      `Consulte e altere o vencimento pelo *app Itaú* ou ligue *4004-4828*${n ? `, ${n}` : ""}.`,
  },
  {
    chaves: ["bloqueio", "bloqueado", "perda", "roubo", "roubado", "perdi"],
    resposta: (n) =>
      `Para perda/roubo ou bloqueio${n ? `, ${n}` : ""}, ligue:\n📞 *4004-4828* (capitais)\n📞 *0800 722 4828* (outras regiões)`,
  },
];

function processarDuvida(texto, n) {
  const t = norm(texto);
  for (const item of FAQ) {
    if (item.chaves.some((c) => t.includes(norm(c)))) {
      return item.resposta(n);
    }
  }
  return (
    `${n ? `${n}, para` : "Para"} dúvidas gerais, você pode comparecer à loja! 😊\n\n` +
    HORARIO_GERAL
  );
}

// ─── PROCESSADOR DE MENSAGENS ──────────────────────────────────
async function processarMensagem(numero, texto) {
  const sessao = getSessao(numero);
  const msg = texto.trim();
  const n = sessao.primeiroNome;

  // ── MENU ──
  if (sessao.step === "menu") {
    if (msg === "1") {
      sessao.step = "duvidas";
      await enviarMensagem(numero, `${n ? `Claro, *${n}*! ` : "Claro! "}Me conta sua dúvida sobre o Cartão Passaí Visa Gold. 😊`);
    } else if (msg === "2") {
      if (!sessao.nome) {
        sessao.step = "cred_nome";
        await enviarMensagem(numero, "Ótimo! Para iniciar a análise de crédito, preciso do seu *nome completo*. 😊");
      } else {
        sessao.step = "cred_cpf";
        await enviarMensagem(numero, `Ótimo, *${n}*! Me informe seu *CPF* (somente números):`);
      }
    } else if (msg === "3") {
      if (!sessao.nome) {
        sessao.step = "ag_nome";
        await enviarMensagem(numero, "Para agendar, preciso do seu *nome completo* primeiro. 😊");
      } else {
        sessao.step = "ag_motivo";
        await enviarMensagem(
          numero,
          `*${n}*, qual é o motivo do agendamento?\n\n1️⃣ - Redução/isenção de mensalidade\n2️⃣ - Problema com app Itaú\n3️⃣ - Outro problema com o cartão\n\n_Digite o número da opção._`
        );
      }
    } else if (msg === "4") {
      if (!sessao.nome) {
        sessao.step = "fat_nome";
        await enviarMensagem(numero, "Para solicitar sua fatura, preciso do seu *nome completo*. 📄");
      } else {
        sessao.step = "fat_cpf";
        await enviarMensagem(numero, `Oi novamente, *${n}*! Me informe seu *CPF* para localizar seu cadastro:`);
      }
    } else {
      await enviarMenu(numero, sessao);
    }
    return;
  }

  // ── DÚVIDAS ──
  if (sessao.step === "duvidas") {
    const resposta = processarDuvida(msg, n);
    await enviarMensagem(numero, resposta);
    await enviarMensagem(numero, "Posso te ajudar em mais alguma coisa?\n\nDigite *menu* para voltar ao início.");
    sessao.step = "menu_volta";
    return;
  }

  // ── VOLTAR AO MENU ──
  if (sessao.step === "menu_volta" || norm(msg).includes("menu") || msg === "0") {
    await enviarMenu(numero, sessao);
    return;
  }

  // ── CRÉDITO ──
  if (sessao.step === "cred_nome") {
    sessao.nome = msg;
    sessao.primeiroNome = extrairPrimeiro(msg);
    sessao.step = "cred_cpf";
    await enviarMensagem(numero, `Prazer, *${sessao.primeiroNome}*! 😊 Agora me informe seu *CPF* (somente números):`);
    return;
  }

  if (sessao.step === "cred_cpf") {
    const cpf = msg.replace(/\D/g, "");
    if (cpf.length === 11) {
      sessao.cpf = cpf;
      sessao.step = "aguardando_mova_credito";
      await enviarMensagem(
        numero,
        `CPF *${formatCPF(cpf)}* recebido! ✅\n\nEncaminhando para análise, *${sessao.primeiroNome}*. Aguarde um instante enquanto consultamos o sistema MOVA+... 🔍`
      );
      await notificarAtendente(
        `📋 *SOLICITAÇÃO DE ANÁLISE DE CRÉDITO*\n\n` +
        `👤 Cliente: *${sessao.nome}*\n` +
        `🪪 CPF: *${formatCPF(cpf)}*\n` +
        `📱 WhatsApp do cliente: *${formatCel(numero)}*\n\n` +
        `🔍 Consulte no *MOVA+* e responda neste número:\n` +
        `✅ *APROVADO ${numero}*\n` +
        `❌ *NEGADO ${numero}*\n` +
        `⏳ *PENDENTE ${numero}*`
      );
    } else {
      await enviarMensagem(numero, `CPF inválido, *${sessao.primeiroNome}*. Informe os *11 dígitos* sem pontos ou traços:`);
    }
    return;
  }

  // ── AGENDAMENTO ──
  if (sessao.step === "ag_nome") {
    sessao.nome = msg;
    sessao.primeiroNome = extrairPrimeiro(msg);
    sessao.step = "ag_motivo";
    await enviarMensagem(
      numero,
      `Prazer, *${sessao.primeiroNome}*! 😊\n\nQual é o motivo do agendamento?\n\n1️⃣ - Redução/isenção de mensalidade\n2️⃣ - Problema com app Itaú\n3️⃣ - Outro problema com o cartão\n\n_Digite o número da opção._`
    );
    return;
  }

  if (sessao.step === "ag_motivo") {
    if (msg === "1") {
      sessao.motivoAg = "Redução/isenção de mensalidade";
      sessao.tipoAg = "mensalidade";
      sessao.step = "ag_data";
      await enviarMensagem(
        numero,
        `⚠️ O atendimento de mensalidade segue o *horário bancário Itaú*:\n*Segunda a sexta, das 11h às 16h*.\n\n` +
        `Escolha uma data disponível, *${sessao.primeiroNome}*:\n\n` +
        `1️⃣ Seg 16/06\n2️⃣ Ter 17/06\n3️⃣ Qua 18/06\n4️⃣ Qui 19/06\n5️⃣ Sex 20/06\n\n_Digite o número da data._`
      );
    } else if (msg === "2") {
      sessao.motivoAg = "Problema com app Itaú";
      sessao.tipoAg = "geral";
      sessao.step = "ag_data";
      await enviarMensagem(
        numero,
        `Escolha uma data disponível, *${sessao.primeiroNome}*:\n\n` +
        `1️⃣ Seg 16/06\n2️⃣ Ter 17/06\n3️⃣ Qua 18/06\n4️⃣ Qui 19/06\n5️⃣ Sex 20/06\n6️⃣ Sáb 21/06\n\n_Digite o número da data._`
      );
    } else if (msg === "3") {
      sessao.tipoAg = "geral";
      sessao.step = "ag_descricao";
      await enviarMensagem(numero, `Me descreve o problema ou dificuldade que está enfrentando com o cartão, *${sessao.primeiroNome}*:`);
    } else {
      await enviarMensagem(numero, "Por favor, digite *1*, *2* ou *3* para escolher o motivo.");
    }
    return;
  }

  if (sessao.step === "ag_descricao") {
    sessao.motivoAg = "Outro problema: " + msg;
    sessao.step = "ag_data";
    await enviarMensagem(
      numero,
      `Entendido! Escolha uma data disponível, *${sessao.primeiroNome}*:\n\n` +
      `1️⃣ Seg 16/06\n2️⃣ Ter 17/06\n3️⃣ Qua 18/06\n4️⃣ Qui 19/06\n5️⃣ Sex 20/06\n6️⃣ Sáb 21/06\n\n_Digite o número da data._`
    );
    return;
  }

  if (sessao.step === "ag_data") {
    const datasMensalidade = ["Seg 16/06","Ter 17/06","Qua 18/06","Qui 19/06","Sex 20/06"];
    const datasGeral = [...datasMensalidade, "Sáb 21/06"];
    const lista = sessao.tipoAg === "mensalidade" ? datasMensalidade : datasGeral;
    const idx = parseInt(msg) - 1;
    if (!isNaN(idx) && idx >= 0 && idx < lista.length) {
      sessao.dataAg = lista[idx];
      sessao.step = "aguardando_confirmacao_ag";
      const horarioInfo = sessao.tipoAg === "mensalidade" ? "11h às 16h (seg-sex, horário Itaú)" : "10h às 20h (seg-sab)";
      await enviarMensagem(numero, `Ótimo, *${sessao.primeiroNome}*! Enviando sua solicitação para confirmação... 📅`);
      await notificarAtendente(
        `📅 *SOLICITAÇÃO DE AGENDAMENTO*\n\n` +
        `👤 Cliente: *${sessao.nome}*\n` +
        `📋 Motivo: *${sessao.motivoAg}*\n` +
        `🗓️ Data solicitada: *${sessao.dataAg}*\n` +
        `🕙 Horário: *${horarioInfo}*\n` +
        `📱 WhatsApp do cliente: *${formatCel(numero)}*\n\n` +
        `Por favor, confirme respondendo:\n` +
        `✅ *AGENDADO ${numero}*\n` +
        `🔄 *REAGENDAR ${numero}*`
      );
      await enviarMensagem(numero, `Solicitação enviada! Aguarde a confirmação da data, *${sessao.primeiroNome}*. Te avisarei assim que confirmado. 😊`);
    } else {
      await enviarMensagem(numero, `Por favor, escolha uma opção válida digitando o número correspondente.`);
    }
    return;
  }

  // ── FATURA ──
  if (sessao.step === "fat_nome") {
    sessao.nome = msg;
    sessao.primeiroNome = extrairPrimeiro(msg);
    sessao.step = "fat_cpf";
    await enviarMensagem(numero, `Oi, *${sessao.primeiroNome}*! 😊 Preciso do seu *CPF* para localizar seu cadastro:`);
    return;
  }

  if (sessao.step === "fat_cpf") {
    const cpf = msg.replace(/\D/g, "");
    if (cpf.length === 11) {
      sessao.cpf = cpf;
      sessao.step = "fat_cel";
      await enviarMensagem(
        numero,
        `CPF *${formatCPF(cpf)}* localizado! ✅\n\nAgora confirme o *número de celular cadastrado no seu cartão* para onde enviaremos a fatura:\n_Ex: 63 99999-9999_`
      );
    } else {
      await enviarMensagem(numero, `CPF inválido, *${sessao.primeiroNome}*. Informe os *11 dígitos* sem pontos ou traços:`);
    }
    return;
  }

  if (sessao.step === "fat_cel") {
    const cel = msg.replace(/\D/g, "");
    if (cel.length >= 10 && cel.length <= 11) {
      sessao.celular = cel;
      sessao.step = "fat_confirmar";
      await enviarMensagem(
        numero,
        `*${sessao.primeiroNome}*, confirmo o envio da fatura para:\n\n📱 *${formatCel(cel)}*\n\nEsse é o número cadastrado no seu cartão?\n\n1️⃣ Sim, esse é o número\n2️⃣ Não, quero corrigir\n\n_Digite 1 ou 2._`
      );
    } else {
      await enviarMensagem(numero, `Número inválido, *${sessao.primeiroNome}*. Informe com DDD. Ex: _63 99999-9999_`);
    }
    return;
  }

  if (sessao.step === "fat_confirmar") {
    if (msg === "1") {
      sessao.step = "aguardando_mova_fatura";
      await enviarMensagem(
        numero,
        `Perfeito! Estou encaminhando sua solicitação para o atendente realizar o envio pelo MOVA+, *${sessao.primeiroNome}*. Aguarde um instante... 📄`
      );
      await notificarAtendente(
        `📄 *SOLICITAÇÃO DE ENVIO DE FATURA*\n\n` +
        `👤 Cliente: *${sessao.nome}*\n` +
        `🪪 CPF: *${formatCPF(sessao.cpf)}*\n` +
        `📱 Celular cadastrado: *${formatCel(sessao.celular)}*\n` +
        `📱 WhatsApp do cliente: *${formatCel(numero)}*\n\n` +
        `🔍 Envie a fatura pelo *MOVA+* e confirme respondendo:\n` +
        `✅ *FATURA_OK ${numero}*\n` +
        `❌ *FATURA_ERRO ${numero}*`
      );
    } else if (msg === "2") {
      sessao.step = "fat_cel";
      await enviarMensagem(numero, `Tudo bem! Me informe o número correto com DDD, *${sessao.primeiroNome}*. 😊`);
    } else {
      await enviarMensagem(numero, "Por favor, digite *1* para confirmar ou *2* para corrigir o número.");
    }
    return;
  }

  // Fallback
  await enviarMenu(numero, sessao);
}

// ─── RESPOSTAS DO ATENDENTE ────────────────────────────────────
// O atendente responde no número corporativo com comandos simples
// Ex: "APROVADO 5563999999999"
async function processarRespostaAtendente(texto) {
  const msg = texto.trim().toUpperCase();

  // Crédito
  if (msg.startsWith("APROVADO ")) {
    const numeroCliente = msg.replace("APROVADO ", "").trim();
    const sessao = getSessao(numeroCliente);
    sessao.step = "menu";
    await enviarMensagem(
      numeroCliente,
      `🎉 Ótima notícia, *${sessao.primeiroNome}*! Sua análise foi *APROVADA* pelo MOVA+!\n\n` +
      `📍 Compareça a uma loja Assaí Atacadista para retirar seu cartão.\n\n` +
      `${HORARIO_GERAL}\n\n` +
      `⚠️ *Atenção:* o titular do CPF deve estar *presente* para receber o cartão. 😊`
    );
    await enviarMenu(numeroCliente, sessao);
  }
  else if (msg.startsWith("NEGADO ")) {
    const numeroCliente = msg.replace("NEGADO ", "").trim();
    const sessao = getSessao(numeroCliente);
    sessao.step = "menu";
    await enviarMensagem(
      numeroCliente,
      `Olá, *${sessao.primeiroNome}*. Infelizmente a análise *não foi aprovada* no momento.\n\nNão desanima! Você pode tentar novamente após 90 dias ou verificar sua situação no *Serasa*. 😊`
    );
    await enviarMenu(numeroCliente, sessao);
  }
  else if (msg.startsWith("PENDENTE ")) {
    const numeroCliente = msg.replace("PENDENTE ", "").trim();
    const sessao = getSessao(numeroCliente);
    sessao.step = "menu";
    await enviarMensagem(
      numeroCliente,
      `Olá, *${sessao.primeiroNome}*! Sua análise ficou *pendente* de documentação complementar.\n\nNossa equipe entrará em contato pelo WhatsApp. 😊`
    );
    await enviarMenu(numeroCliente, sessao);
  }
  // Agendamento
  else if (msg.startsWith("AGENDADO ")) {
    const numeroCliente = msg.replace("AGENDADO ", "").trim();
    const sessao = getSessao(numeroCliente);
    const horarioMsg = sessao.tipoAg === "mensalidade" ? HORARIO_MENSALIDADE : HORARIO_GERAL;
    sessao.step = "menu";
    await enviarMensagem(
      numeroCliente,
      `✅ Agendamento confirmado, *${sessao.primeiroNome}*!\n\n` +
      `🗓️ *Data:* ${sessao.dataAg}\n` +
      `📋 *Motivo:* ${sessao.motivoAg}\n\n` +
      `${horarioMsg}\n\n` +
      `Nossa equipe estará esperando por você. Qualquer dúvida, é só chamar! 😊`
    );
    await enviarMenu(numeroCliente, sessao);
  }
  else if (msg.startsWith("REAGENDAR ")) {
    const numeroCliente = msg.replace("REAGENDAR ", "").trim();
    const sessao = getSessao(numeroCliente);
    sessao.step = "ag_data";
    const isMensalidade = sessao.tipoAg === "mensalidade";
    await enviarMensagem(
      numeroCliente,
      `Hmm, *${sessao.primeiroNome}*, essa data não está disponível. Vamos escolher outra? 😊\n\n` +
      (isMensalidade
        ? `1️⃣ Seg 16/06\n2️⃣ Ter 17/06\n3️⃣ Qua 18/06\n4️⃣ Qui 19/06\n5️⃣ Sex 20/06`
        : `1️⃣ Seg 16/06\n2️⃣ Ter 17/06\n3️⃣ Qua 18/06\n4️⃣ Qui 19/06\n5️⃣ Sex 20/06\n6️⃣ Sáb 21/06`) +
      `\n\n_Digite o número da data._`
    );
  }
  // Fatura
  else if (msg.startsWith("FATURA_OK ")) {
    const numeroCliente = msg.replace("FATURA_OK ", "").trim();
    const sessao = getSessao(numeroCliente);
    sessao.step = "menu";
    await enviarMensagem(
      numeroCliente,
      `✅ *${sessao.primeiroNome}*, sua fatura foi enviada com sucesso pelo MOVA+ para o número *${formatCel(sessao.celular)}*! 📲\n\nFique de olho no WhatsApp, chegará em instantes. 😊\n\n${AVISO_FATURA_PROBLEMA}`
    );
    await enviarMenu(numeroCliente, sessao);
  }
  else if (msg.startsWith("FATURA_ERRO ")) {
    const numeroCliente = msg.replace("FATURA_ERRO ", "").trim();
    const sessao = getSessao(numeroCliente);
    sessao.step = "menu";
    await enviarMensagem(
      numeroCliente,
      `Ops, *${sessao.primeiroNome}*! Tivemos um problema no envio da fatura. 😔\n\n${AVISO_FATURA_PROBLEMA}`
    );
    await enviarMenu(numeroCliente, sessao);
  }
}

// ─── WEBHOOK ───────────────────────────────────────────────────
app.post("/webhook", async (req, res) => {
  res.sendStatus(200); // Responde rápido pra Evolution API

  try {
    const body = req.body;
    if (!body?.data?.message) return;

    const msg = body.data;
    const numero = msg.key?.remoteJid?.replace("@s.whatsapp.net", "");
    const texto = msg.message?.conversation || msg.message?.extendedTextMessage?.text || "";
    const fromMe = msg.key?.fromMe;

    if (!numero || !texto) return;

    // Mensagem do próprio atendente no número corporativo
    if (numero === NUMERO_CORPORATIVO.replace(/\D/g, "") && !fromMe) {
      await processarRespostaAtendente(texto);
      return;
    }

    // Ignora mensagens enviadas pelo próprio bot
    if (fromMe) return;

    await processarMensagem(numero, texto);
  } catch (err) {
    console.error("Erro no webhook:", err.message);
  }
});

app.get("/", (req, res) => res.send("Bot Passaí rodando! ✅"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Bot Passaí rodando na porta ${PORT}`));
