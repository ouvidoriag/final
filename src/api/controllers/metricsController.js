
export async function resetMetrics(req, res) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Reset de métricas não permitido em produção'
    });
  }

  runtimeMetrics.cacheHits = 0;
  runtimeMetrics.cacheMisses = 0;
  runtimeMetrics.pipelineExecutions = 0;
  runtimeMetrics.pipelineErrors = 0;
  runtimeMetrics.endpointCalls = {};
  runtimeMetrics.slowQueries = [];
  runtimeMetrics.startTime = Date.now();

  return res.json({
    message: 'Métricas resetadas',
    timestamp: new Date().toISOString()
  });
}

