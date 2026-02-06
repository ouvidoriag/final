/**
 * Script para testar envio de email via Gmail API
 * Envia um email de teste para verificar se a configuração está funcionando
 */

import { sendEmail } from '../../src/services/email-notifications/gmailService.js';

async function enviarEmailTeste() {
    console.log('📧 Enviando email de teste...\n');

    const destinatario = 'contato.ribeirowellington@gmail.com';
    const assunto = '✅ Teste de Email - Sistema de Ouvidoria';

    const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 30px;
          border-radius: 10px 10px 0 0;
          text-align: center;
        }
        .content {
          background: #f8f9fa;
          padding: 30px;
          border-radius: 0 0 10px 10px;
        }
        .success-badge {
          background: #10b981;
          color: white;
          padding: 10px 20px;
          border-radius: 20px;
          display: inline-block;
          margin: 20px 0;
          font-weight: bold;
        }
        .info-box {
          background: white;
          padding: 20px;
          border-left: 4px solid #667eea;
          margin: 20px 0;
          border-radius: 5px;
        }
        .footer {
          text-align: center;
          color: #666;
          font-size: 12px;
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #ddd;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>🎉 Sistema de Email Configurado!</h1>
      </div>
      <div class="content">
        <div class="success-badge">✅ Teste Bem-Sucedido</div>
        
        <p>Olá!</p>
        
        <p>Este é um email de teste do <strong>Sistema de Ouvidoria de Duque de Caxias</strong>.</p>
        
        <div class="info-box">
          <h3>📋 Informações do Teste</h3>
          <ul>
            <li><strong>Data/Hora:</strong> ${new Date().toLocaleString('pt-BR')}</li>
            <li><strong>Serviço:</strong> Gmail API</li>
            <li><strong>Status:</strong> Funcionando corretamente ✅</li>
          </ul>
        </div>
        
        <p>O sistema de notificações por email está configurado e pronto para uso!</p>
        
        <p><strong>Recursos disponíveis:</strong></p>
        <ul>
          <li>✉️ Envio de notificações automáticas</li>
          <li>📊 Relatórios diários por email</li>
          <li>🔔 Alertas de vencimento de prazos</li>
          <li>📧 Resumos personalizados por secretaria</li>
        </ul>
        
        <p>Se você recebeu este email, significa que tudo está funcionando perfeitamente!</p>
        
        <div class="footer">
          <p>Este é um email automático do Sistema de Ouvidoria</p>
          <p>Duque de Caxias - RJ</p>
        </div>
      </div>
    </body>
    </html>
  `;

    const textBody = `
    ✅ TESTE DE EMAIL - SISTEMA DE OUVIDORIA
    
    Olá!
    
    Este é um email de teste do Sistema de Ouvidoria de Duque de Caxias.
    
    INFORMAÇÕES DO TESTE:
    - Data/Hora: ${new Date().toLocaleString('pt-BR')}
    - Serviço: Gmail API
    - Status: Funcionando corretamente ✅
    
    O sistema de notificações por email está configurado e pronto para uso!
    
    RECURSOS DISPONÍVEIS:
    - Envio de notificações automáticas
    - Relatórios diários por email
    - Alertas de vencimento de prazos
    - Resumos personalizados por secretaria
    
    Se você recebeu este email, significa que tudo está funcionando perfeitamente!
    
    ---
    Este é um email automático do Sistema de Ouvidoria
    Duque de Caxias - RJ
  `;

    try {
        const resultado = await sendEmail(
            destinatario,
            assunto,
            htmlBody,
            textBody
        );

        console.log('✅ Email enviado com sucesso!');
        console.log('📬 Destinatário:', destinatario);
        console.log('📝 Assunto:', assunto);
        console.log('🆔 Message ID:', resultado.messageId);
        console.log('🧵 Thread ID:', resultado.threadId);
        console.log('\n🎉 Verifique a caixa de entrada do destinatário!');

    } catch (error) {
        console.error('❌ Erro ao enviar email:', error.message);
        console.error('\n💡 Dicas:');
        console.error('   - Verifique se o token está válido');
        console.error('   - Execute: npm run gmail:auth para reautorizar');
        console.error('   - Verifique a conexão com a internet');
        process.exit(1);
    }
}

// Executar
enviarEmailTeste();
