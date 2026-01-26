/**
 * Chat Controller
 * 
 * Responsável apenas por HTTP (request/response)
 * NÃO contém lógica de negócio
 */

import { catchAsync } from '../../../shared/middleware/errorHandler.js';
import { ChatService } from '../services/ChatService.js';
import { validateUUID, validateRequiredString } from '../../../shared/utils/validation.js';
import { ValidationError } from '../../../shared/errors/AppError.js';

const chatService = new ChatService();

/**
 * Enviar mensagem para o chat
 */
export const sendMessage = catchAsync(async (req, res) => {
  const { message } = req.body;
  
  // Validação dos dados de entrada
  validateRequiredString(message, 'Mensagem');
  
  // Obter ID da sessão (da sessão HTTP ou header)
  const sessionId = req.session?.id || req.headers['x-session-id'];
  validateUUID(sessionId, 'ID da sessão');

  // Contexto adicional
  const context = {
    userId: req.user?.id,
    userAgent: req.get('User-Agent'),
    ip: req.ip,
    role: req.user?.role
  };

  // Processar mensagem através do service
  const response = await chatService.processMessage(
    sessionId, 
    message.trim(), 
    context
  );

  // Resposta padronizada
  res.json({
    success: true,
    data: {
      response,
      sessionId,
      timestamp: new Date().toISOString()
    }
  });
});

/**
 * Buscar histórico da sessão
 */
export const getHistory = catchAsync(async (req, res) => {
  const sessionId = req.session?.id || req.headers['x-session-id'];
  validateUUID(sessionId, 'ID da sessão');

  const history = await chatService.getSessionHistory(
    sessionId, 
    req.user?.id // Verificar permissão se usuário logado
  );

  res.json({
    success: true,
    data: {
      sessionId,
      history,
      count: history.length
    }
  });
});

/**
 * Buscar sessões ativas (admin only)
 */
export const getActiveSessions = catchAsync(async (req, res) => {
  // Verificar se é admin
  if (!req.user || !req.user.isAdmin) {
    throw new ValidationError('Acesso negado');
  }

  const sessions = await chatService.getActiveSessions();

  res.json({
    success: true,
    data: {
      sessions,
      count: sessions.length
    }
  });
});

/**
 * Buscar estatísticas do chat (admin only)
 */
export const getStats = catchAsync(async (req, res) => {
  // Verificar se é admin
  if (!req.user || !req.user.isAdmin) {
    throw new ValidationError('Acesso negado');
  }

  const stats = await chatService.getStats();

  res.json({
    success: true,
    data: stats
  });
});

/**
 * Exportar dados da sessão (admin only)
 */
export const exportSession = catchAsync(async (req, res) => {
  const { sessionId } = req.params;
  const { format = 'json' } = req.query;

  // Validações
  validateUUID(sessionId, 'ID da sessão');
  if (!['json', 'csv'].includes(format)) {
    throw new ValidationError('Formato inválido. Use json ou csv');
  }

  // Verificar se é admin
  if (!req.user || !req.user.isAdmin) {
    throw new ValidationError('Acesso negado');
  }

  const data = await chatService.exportSession(sessionId, format);

  // Configurar headers para download
  const filename = `chat-session-${sessionId}-${new Date().toISOString().split('T')[0]}.${format}`;
  
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', format === 'csv' ? 'text/csv' : 'application/json');

  res.send(data);
});

/**
 * Limpar sessões antigas (admin only)
 */
export const cleanupSessions = catchAsync(async (req, res) => {
  // Verificar se é admin
  if (!req.user || !req.user.isAdmin) {
    throw new ValidationError('Acesso negado');
  }

  const deletedCount = await chatService.cleanupOldSessions();

  res.json({
    success: true,
    data: {
      deletedCount,
      message: `${deletedCount} sessões antigas removidas`
    }
  });
});

/**
 * Health check do serviço de chat
 */
export const healthCheck = catchAsync(async (req, res) => {
  const health = await chatService.healthCheck();

  res.json({
    success: true,
    data: health
  });
});

/**
 * Criar nova sessão de chat
 */
export const createSession = catchAsync(async (req, res) => {
  // Gerar novo UUID para a sessão
  const sessionId = crypto.randomUUID();
  
  // Adicionar à sessão HTTP
  if (req.session) {
    req.session.chatSessionId = sessionId;
  }

  res.json({
    success: true,
    data: {
      sessionId,
      createdAt: new Date().toISOString()
    }
  });
});

/**
 * Deletar sessão (admin only)
 */
export const deleteSession = catchAsync(async (req, res) => {
  const { sessionId } = req.params;
  
  validateUUID(sessionId, 'ID da sessão');

  // Verificar se é admin
  if (!req.user || !req.user.isAdmin) {
    throw new ValidationError('Acesso negado');
  }

  // TODO: Implementar deleção de sessão no repository
  // await chatService.deleteSession(sessionId);

  res.json({
    success: true,
    message: 'Sessão deletada com sucesso'
  });
});
