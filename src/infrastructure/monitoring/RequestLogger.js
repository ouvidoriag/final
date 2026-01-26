/**
 * Request Logger Estruturado
 * 
 * Logs com requestId para tracing completo
 * Base para métricas e monitoring
 */

import { v4 as uuidv4 } from 'uuid';
import { logger } from '../../utils/logger.js';

export class RequestLogger {
  constructor() {
    this.activeRequests = new Map();
  }

  /**
   * Middleware para adicionar requestId e logar requests
   */
  middleware() {
    return (req, res, next) => {
      const requestId = uuidv4();
      const startTime = Date.now();

      // Adicionar requestId ao request
      req.requestId = requestId;
      req.startTime = startTime;

      // Log de request
      logger.info('Request started', {
        requestId,
        method: req.method,
        url: req.url,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        userId: req.user?.id,
        timestamp: new Date().toISOString()
      });

      // Salvar request ativo
      this.activeRequests.set(requestId, {
        method: req.method,
        url: req.url,
        startTime,
        userId: req.user?.id
      });

      // Interceptar response
      const originalSend = res.send;
      res.send = function(data) {
        const duration = Date.now() - startTime;
        const statusCode = res.statusCode;

        // Log de response
        logger.info('Request completed', {
          requestId,
          method: req.method,
          url: req.url,
          statusCode,
          duration,
          userId: req.user?.id,
          responseSize: data ? data.length : 0,
          timestamp: new Date().toISOString()
        });

        // Remover request ativo
        this.activeRequests.delete(requestId);

        // Chamar send original
        originalSend.call(this, data);
      }.bind(this);

      next();
    };
  }

  /**
   * Obter requests ativos
   */
  getActiveRequests() {
    const now = Date.now();
    const active = [];

    for (const [requestId, info] of this.activeRequests) {
      const duration = now - info.startTime;
      active.push({
        requestId,
        ...info,
        duration,
        status: 'active'
      });
    }

    return active.sort((a, b) => b.duration - a.duration);
  }

  /**
   * Obter requests lentos (acima de X segundos)
   */
  getSlowRequests(thresholdMs = 5000) {
    const now = Date.now();
    const slow = [];

    for (const [requestId, info] of this.activeRequests) {
      const duration = now - info.startTime;
      if (duration > thresholdMs) {
        slow.push({
          requestId,
          ...info,
          duration,
          status: 'slow'
        });
      }
    }

    return slow.sort((a, b) => b.duration - a.duration);
  }

  /**
   * Limpar requests expirados
   */
  cleanup(maxAgeMs = 300000) { // 5 minutos
    const now = Date.now();
    let cleaned = 0;

    for (const [requestId, info] of this.activeRequests) {
      const age = now - info.startTime;
      if (age > maxAgeMs) {
        this.activeRequests.delete(requestId);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      logger.info(`Cleaned up ${cleaned} expired requests`);
    }

    return cleaned;
  }
}

// Singleton global
export const requestLogger = new RequestLogger();

// Iniciar limpeza automática
setInterval(() => {
  requestLogger.cleanup();
}, 60000); // A cada minuto
