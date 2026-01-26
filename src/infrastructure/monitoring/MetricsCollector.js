/**
 * Coletor de Métricas
 * 
 * Coleta métricas reais do sistema para otimização
 * Base para decisions de performance
 */

import { EventEmitter } from 'events';
import { logger } from '../../utils/logger.js';

export class MetricsCollector extends EventEmitter {
  constructor() {
    super();
    this.metrics = {
      requests: {
        total: 0,
        success: 0,
        error: 0,
        byEndpoint: new Map(),
        byMethod: new Map(),
        byStatusCode: new Map()
      },
      cache: {
        hits: 0,
        misses: 0,
        sets: 0,
        deletes: 0,
        errors: 0,
        hitRate: 0
      },
      database: {
        queries: 0,
        slowQueries: 0,
        errors: 0,
        avgResponseTime: 0
      },
      performance: {
        avgResponseTime: 0,
        p95ResponseTime: 0,
        p99ResponseTime: 0,
        slowRequests: 0
      },
      system: {
        memory: process.memoryUsage(),
        uptime: process.uptime(),
        timestamp: Date.now()
      }
    };

    this.responseTimes = [];
    this.startCollection();
  }

  /**
   * Iniciar coleta de métricas
   */
  startCollection() {
    // Coletar métricas de sistema a cada 30 segundos
    setInterval(() => {
      this.collectSystemMetrics();
    }, 30000);

    // Limpar array de response times antigos (manter últimos 1000)
    setInterval(() => {
      if (this.responseTimes.length > 1000) {
        this.responseTimes = this.responseTimes.slice(-1000);
      }
    }, 60000);

    logger.info('Metrics collector started');
  }

  /**
   * Registrar request
   */
  recordRequest(method, url, statusCode, duration, userId) {
    this.metrics.requests.total++;

    // Por status
    if (statusCode >= 200 && statusCode < 300) {
      this.metrics.requests.success++;
    } else {
      this.metrics.requests.error++;
    }

    // Por endpoint
    const endpoint = this.getEndpointKey(method, url);
    const endpointStats = this.metrics.requests.byEndpoint.get(endpoint) || {
      count: 0,
      totalDuration: 0,
      avgDuration: 0,
      errors: 0
    };

    endpointStats.count++;
    endpointStats.totalDuration += duration;
    endpointStats.avgDuration = endpointStats.totalDuration / endpointStats.count;

    if (statusCode >= 400) {
      endpointStats.errors++;
    }

    this.metrics.requests.byEndpoint.set(endpoint, endpointStats);

    // Por método
    const methodStats = this.metrics.requests.byMethod.get(method) || 0;
    this.metrics.requests.byMethod.set(method, methodStats + 1);

    // Por status code
    const statusStats = this.metrics.requests.byStatusCode.get(statusCode) || 0;
    this.metrics.requests.byStatusCode.set(statusCode, statusStats + 1);

    // Performance
    this.responseTimes.push(duration);
    this.updatePerformanceMetrics();

    // Emitir evento
    this.emit('request', {
      method,
      url,
      statusCode,
      duration,
      userId,
      timestamp: Date.now()
    });
  }

  /**
   * Registrar operação de cache
   */
  recordCacheOperation(operation, key, hit = null) {
    switch (operation) {
      case 'hit':
        this.metrics.cache.hits++;
        break;
      case 'miss':
        this.metrics.cache.misses++;
        break;
      case 'set':
        this.metrics.cache.sets++;
        break;
      case 'delete':
        this.metrics.cache.deletes++;
        break;
      case 'error':
        this.metrics.cache.errors++;
        break;
    }

    // Calcular hit rate
    const total = this.metrics.cache.hits + this.metrics.cache.misses;
    this.metrics.cache.hitRate = total > 0 ? (this.metrics.cache.hits / total) * 100 : 0;

    this.emit('cache', {
      operation,
      key,
      hit,
      timestamp: Date.now()
    });
  }

  /**
   * Registrar query de banco
   */
  recordDatabaseQuery(operation, duration, error = null) {
    this.metrics.database.queries++;

    if (duration > 1000) {
      this.metrics.database.slowQueries++;
    }

    if (error) {
      this.metrics.database.errors++;
    }

    // Atualizar tempo médio
    this.metrics.database.avgResponseTime = 
      (this.metrics.database.avgResponseTime + duration) / 2;

    this.emit('database', {
      operation,
      duration,
      error,
      timestamp: Date.now()
    });
  }

  /**
   * Coletar métricas do sistema
   */
  collectSystemMetrics() {
    this.metrics.system = {
      memory: process.memoryUsage(),
      uptime: process.uptime(),
      timestamp: Date.now(),
      activeHandles: process._getActiveHandles().length,
      activeRequests: process._getActiveRequests().length
    };

    this.emit('system', this.metrics.system);
  }

  /**
   * Atualizar métricas de performance
   */
  updatePerformanceMetrics() {
    if (this.responseTimes.length === 0) return;

    const sorted = [...this.responseTimes].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, val) => acc + val, 0);

    this.metrics.performance.avgResponseTime = sum / sorted.length;
    this.metrics.performance.p95ResponseTime = sorted[Math.floor(sorted.length * 0.95)];
    this.metrics.performance.p99ResponseTime = sorted[Math.floor(sorted.length * 0.99)];
    this.metrics.performance.slowRequests = sorted.filter(time => time > 5000).length;
  }

  /**
   * Obter chave de endpoint
   */
  getEndpointKey(method, url) {
    // Remover IDs e parâmetros da URL
    const cleanUrl = url
      .replace(/\/[a-f0-9]{24}/g, '/:id')
      .replace(/\/\d+/g, '/:id')
      .split('?')[0];

    return `${method} ${cleanUrl}`;
  }

  /**
   * Obter métricas completas
   */
  getMetrics() {
    return {
      ...this.metrics,
      requests: {
        ...this.metrics.requests,
        byEndpoint: Object.fromEntries(this.metrics.requests.byEndpoint),
        byMethod: Object.fromEntries(this.metrics.requests.byMethod),
        byStatusCode: Object.fromEntries(this.metrics.requests.byStatusCode)
      },
      timestamp: Date.now()
    };
  }

  /**
   * Obter endpoints mais lentos
   */
  getSlowEndpoints(limit = 10) {
    const endpoints = Array.from(this.metrics.requests.byEndpoint.entries())
      .map(([endpoint, stats]) => ({
        endpoint,
        ...stats
      }))
      .sort((a, b) => b.avgDuration - a.avgDuration)
      .slice(0, limit);

    return endpoints;
  }

  /**
   * Obter endpoints com mais erros
   */
  getErrorEndpoints(limit = 10) {
    const endpoints = Array.from(this.metrics.requests.byEndpoint.entries())
      .map(([endpoint, stats]) => ({
        endpoint,
        ...stats,
        errorRate: stats.count > 0 ? (stats.errors / stats.count) * 100 : 0
      }))
      .filter(ep => ep.errors > 0)
      .sort((a, b) => b.errorRate - a.errorRate)
      .slice(0, limit);

    return endpoints;
  }

  /**
   * Resetar métricas
   */
  reset() {
    this.metrics.requests = {
      total: 0,
      success: 0,
      error: 0,
      byEndpoint: new Map(),
      byMethod: new Map(),
      byStatusCode: new Map()
    };
    this.metrics.cache = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      errors: 0,
      hitRate: 0
    };
    this.responseTimes = [];

    logger.info('Metrics reset');
    this.emit('reset', { timestamp: Date.now() });
  }
}

// Singleton global
export const metricsCollector = new MetricsCollector();
