/**
 * Chat Service
 * 
 * Contém toda a lógica de negócio do chat
 * NÃO fala diretamente com o banco (usa repository)
 */

import { geminiHelper } from '../../../utils/geminiHelper.js';
import { ChatRepository } from '../repositories/ChatRepository.js';
import { ValidationError, ForbiddenError } from '../../../shared/errors/AppError.js';
import { validateUUID, validateRequiredString } from '../../../shared/utils/validation.js';

export class ChatService {
  constructor() {
    this.repository = new ChatRepository();
  }

  /**
   * Processar mensagem do usuário
   */
  async processMessage(sessionId, message, context = {}) {
    // Validações
    validateUUID(sessionId, 'ID da sessão');
    validateRequiredString(message, 'Mensagem');

    const trimmedMessage = message.trim();
    if (trimmedMessage.length === 0) {
      throw new ValidationError('Mensagem não pode estar vazia');
    }

    if (trimmedMessage.length > 2000) {
      throw new ValidationError('Mensagem muito longa (máximo 2000 caracteres)');
    }

    // Regra: limite de 100 mensagens por sessão
    const messageCount = await this.repository.countBySessionId(sessionId);
    if (messageCount >= 100) {
      throw new ForbiddenError('Limite de 100 mensagens por sessão atingido');
    }

    // Regra: rate limiting por sessão (máximo 10 mensagens por minuto)
    const recentMessages = await this.repository.findBySessionId(sessionId);
    const oneMinuteAgo = new Date(Date.now() - 60000);
    const recentCount = recentMessages.filter(msg => 
      new Date(msg.timestamp) > oneMinuteAgo
    ).length;

    if (recentCount >= 10) {
      throw new ForbiddenError('Aguarde um momento antes de enviar outra mensagem');
    }

    // Gerar resposta usando IA
    const response = await this.generateResponse(trimmedMessage, context);

    // Salvar mensagem e resposta
    const messageData = {
      sessionId,
      message: trimmedMessage,
      response,
      timestamp: new Date(),
      userId: context.userId,
      context: {
        userAgent: context.userAgent,
        ip: context.ip
      }
    };

    await this.repository.create(messageData);

    return response;
  }

  /**
   * Buscar histórico da sessão
   */
  async getSessionHistory(sessionId, userId = null) {
    validateUUID(sessionId, 'ID da sessão');

    const history = await this.repository.findBySessionId(sessionId);

    // Se userId fornecido, verificar permissão
    if (userId) {
      const userMessages = history.filter(msg => msg.userId === userId);
      if (userMessages.length === 0) {
        throw new ForbiddenError('Você não tem permissão para ver esta sessão');
      }
    }

    return history;
  }

  /**
   * Gerar resposta usando IA com cache
   */
  async generateResponse(message, context = {}) {
    // Cache para respostas similares (reduzir chamadas à API)
    const cacheKey = `chat:${message.substring(0, 50).toLowerCase()}`;
    
    // TODO: Implementar cache quando CacheManager estiver pronto
    // let cachedResponse = await cacheManager.get(cacheKey);
    // if (cachedResponse) return cachedResponse;

    try {
      const response = await geminiHelper.generateResponse(message, {
        ...context,
        system: 'Você é um assistente da Ouvidoria de Duque de Caxias',
        maxTokens: 500,
        temperature: 0.7
      });

      // TODO: Salvar no cache quando implementado
      // await cacheManager.set(cacheKey, response, 300); // 5 minutos

      return response;
    } catch (error) {
      console.error('Erro ao gerar resposta:', error);
      return 'Desculpe, estou com dificuldades para responder no momento. Tente novamente mais tarde.';
    }
  }

  /**
   * Limpar sessões antigas
   */
  async cleanupOldSessions() {
    const deletedCount = await this.repository.deleteOldSessions(1); // 1 dia
    return deletedCount;
  }

  /**
   * Buscar sessões ativas
   */
  async getActiveSessions() {
    return this.repository.findActiveSessions(24); // últimas 24 horas
  }

  /**
   * Buscar estatísticas do chat
   */
  async getStats() {
    const stats = await this.repository.getStats();
    
    return {
      ...stats,
        avgSessionDuration: this.calculateAvgDuration(stats),
        activeSessions24h: await this.repository.findActiveSessions(24).then(s => s.length)
      };
  }

  /**
   * Calcular duração média das sessões
   */
  calculateAvgDuration(stats) {
    // TODO: Implementar cálculo real quando tivermos dados
    return '15 minutos'; // placeholder
  }

  /**
   * Exportar dados da sessão (para compliance)
   */
  async exportSession(sessionId, format = 'json') {
    validateUUID(sessionId, 'ID da sessão');

    const history = await this.repository.findBySessionId(sessionId);
    
    if (format === 'csv') {
      return this.convertToCSV(history);
    }
    
    return history;
  }

  /**
   * Converter para CSV
   */
  convertToCSV(messages) {
    const headers = ['timestamp', 'message', 'response', 'userId'];
    const rows = messages.map(msg => [
      msg.timestamp,
      `"${msg.message.replace(/"/g, '""')}"`,
      `"${msg.response.replace(/"/g, '""')}"`,
      msg.userId || ''
    ]);

    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  }

  /**
   * Verificar saúde do serviço
   */
  async healthCheck() {
    try {
      const stats = await this.repository.getStats();
      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        stats
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message
      };
    }
  }
}
