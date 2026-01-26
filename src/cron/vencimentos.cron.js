
function getPrazoPorTipo(tipoDeManifestacao) {
  if (!tipoDeManifestacao) return 30;

  const tipo = String(tipoDeManifestacao).toLowerCase().trim();

  if (tipo.includes('sic') ||
    tipo.includes('pedido de informação') ||
    tipo.includes('pedido de informacao') ||
    tipo.includes('informação') ||
    tipo.includes('informacao')) {
    return 20; // SIC: 20 dias
  }

  return 30; // Ouvidoria: 30 dias
}

async function processarVencimentos(diasAlvo, tipoNotificacao, getTemplate) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  // Calcular data alvo
  const dataAlvo = new Date(hoje);
  if (diasAlvo > 0) {
    dataAlvo.setDate(hoje.getDate() + diasAlvo);
  } else {
    dataAlvo.setDate(hoje.getDate() + diasAlvo); // Negativo para 60 dias atrás
  }
  const dataAlvoStr = dataAlvo.toISOString().slice(0, 10);

  console.log(`📧 Verificando vencimentos para ${tipoNotificacao} (data alvo: ${dataAlvoStr})...`);

  // Buscar todas as demandas não concluídas
  
  const records = await Record.find({
    $or: [
      { dataCriacaoIso: { $ne: null, $exists: true } },
      { dataDaCriacao: { $ne: null, $exists: true } }
    ]
  })
    .select('protocolo dataCriacaoIso dataDaCriacao tipoDeManifestacao tema assunto orgaos status statusDemanda data')
    .lean();

  // Coletar protocolos por secretaria
  const porSecretaria = {};

  for (const record of records) {
    // Pular concluídos
    if (isConcluido(record)) continue;

    const dataCriacao = getDataCriacao(record);
    if (!dataCriacao) continue;

    const tipo = record.tipoDeManifestacao ||
      (record.data && typeof record.data === 'object' ? record.data.tipo_de_manifestacao : null) ||
      '';

    const prazo = getPrazoPorTipo(tipo);
    const dataVencimento = calcularDataVencimento(dataCriacao, prazo);
    if (!dataVencimento) continue;

    // Verificar se corresponde à data alvo
    // Para 60+ dias vencido (diasAlvo < 0), mostrar todos vencidos há 60+ dias
    // Para outros tipos, verificar data exata
    if (diasAlvo < 0) {
      // Verificar se está vencido há 60+ dias (dataVencimento <= dataAlvo)
      if (dataVencimento > dataAlvoStr) continue;
    } else {
      // Para 'hoje' e '15', verificar data exata
      if (dataVencimento !== dataAlvoStr) continue;
    }

    const protocolo = record.protocolo ||
      (record.data && typeof record.data === 'object' ? record.data.protocolo : null) ||
      'N/A';

    // Verificar se já foi notificado
    if (await jaFoiNotificado(protocolo, tipoNotificacao)) {
      continue;
    }

    const secretaria = record.orgaos ||
      (record.data && typeof record.data === 'object' ? record.data.orgaos : null) ||
      'N/A';

    const assunto = record.assunto ||
      (record.data && typeof record.data === 'object' ? record.data.assunto : null) ||
      '';

    const diasRestantes = calcularDiasRestantes(dataVencimento, hoje);

    // Agrupar por secretaria
    if (!porSecretaria[secretaria]) {
      porSecretaria[secretaria] = [];
    }

    porSecretaria[secretaria].push({
      protocolo,
      secretaria,
      dataVencimento,
      diasRestantes,
      assunto,
      tipoManifestacao: tipo
    });
  }

  let enviados = 0;
  let erros = 0;

  // Enviar um email por secretaria com todos os protocolos
  for (const [secretaria, protocolos] of Object.entries(porSecretaria)) {
    try {
      // Obter TODOS os emails da secretaria
      
      const emailsSecretaria = await getEmailsSecretariaFromDB(secretaria, null);

      // Obter template com todos os protocolos
      const template = await getTemplate({
        secretaria,
        protocolos: protocolos
      }, prisma);

      // Enviar para TODOS os emails da secretaria
      let primeiroMessageId = null;
      for (const emailSecretaria of emailsSecretaria) {
        try {
          // Enviar email usando o serviço Gmail
          const { messageId } = await sendEmail(
            emailSecretaria,
            template.subject,
            template.html,
            template.text,
            EMAIL_REMETENTE,
            NOME_REMETENTE
          );

          if (!primeiroMessageId) {
            primeiroMessageId = messageId;
          }

          console.log(`✅ Email enviado para ${secretaria} → ${emailSecretaria}`);
        } catch (errorEmail) {
          console.error(`❌ Erro ao enviar para ${emailSecretaria}:`, errorEmail.message);
        }
      }

      // Registrar cada protocolo (apenas uma vez, não por email)
      if (primeiroMessageId) {
        for (const protocoloData of protocolos) {
          await registrarNotificacao({
            protocolo: protocoloData.protocolo,
            secretaria: protocoloData.secretaria,
            emailSecretaria: emailsSecretaria.join(', '), // Salvar todos os emails
            tipoNotificacao,
            dataVencimento: protocoloData.dataVencimento,
            diasRestantes: protocoloData.diasRestantes,
            messageId: primeiroMessageId
          });
        }
        enviados += protocolos.length;
        console.log(`✅ ${protocolos.length} protocolos enviados para ${secretaria} (${emailsSecretaria.length} email(s))`);
      } else {
        erros += protocolos.length;
      }

    } catch (error) {
      erros += protocolos.length;
      console.error(`❌ Erro ao enviar email para ${secretaria}:`, error.message);

      // Registrar erro para cada protocolo
      for (const protocoloData of protocolos) {
        await registrarNotificacao({
          protocolo: protocoloData.protocolo,
          secretaria: protocoloData.secretaria,
          emailSecretaria: getEmailSecretaria(secretaria),
          tipoNotificacao,
          dataVencimento: protocoloData.dataVencimento,
          diasRestantes: protocoloData.diasRestantes,
          messageId: null,
          status: 'erro',
          mensagemErro: error.message
        });
      }
    }
  }

  console.log(`📊 ${tipoNotificacao}: ${enviados} protocolos enviados, ${erros} erros`);

  return { enviados, erros };
}

export async function executarVerificacaoManual(prismaClient) {
  
  // Mantido para compatibilidade, mas não usado
  return await executarVerificacaoVencimentos();
}

