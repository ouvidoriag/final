/**
 * Monitoring Index
 * 
 * Exporta todos os componentes de monitoring
 */

export { RequestLogger, requestLogger } from './RequestLogger.js';
export { MetricsCollector, metricsCollector } from './MetricsCollector.js';

/**
 * Middleware completo de monitoring
 */
export const monitoringMiddleware = [
  requestLogger.middleware(),
  (req, res, next) => {
    const startTime = Date.now();
    
    // Interceptar finalização para coletar métricas
    const originalSend = res.send;
    res.send = function(data) {
      const duration = Date.now() - startTime;
      
      // Registrar métricas
      metricsCollector.recordRequest(
        req.method,
        req.url,
        res.statusCode,
        duration,
        req.user?.id
      );
      
      originalSend.call(this, data);
    };
    
    next();
  }
];
