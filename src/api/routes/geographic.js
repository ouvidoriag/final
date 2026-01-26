

import express from 'express';
import * as geographicController from '../controllers/geographicController.js';

export default function geographicRoutes() {
  const router = express.Router();
  
  // ========== SECRETARIAS ==========
  
  /**
   * GET /api/secretarias
   * Listar todas as secretarias
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/secretarias', (req, res) => geographicController.getSecretarias(req, res));
  
  /**
   * GET /api/secretarias/:district
   * Secretarias filtradas por distrito
   * Params: district - Nome ou código do distrito
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/secretarias/:district', (req, res) => geographicController.getSecretariasByDistrict(req, res));
  
  // ========== DISTRITOS ==========
  
  /**
   * GET /api/distritos
   * Listar todos os distritos com estatísticas
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/distritos', (req, res) => geographicController.getDistritos(req, res));
  
  /**
   * GET /api/distritos/:code
   * Informações de um distrito específico
   * Params: code - Código do distrito
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/distritos/:code', (req, res) => geographicController.getDistritoByCode(req, res));
  
  /**
   * GET /api/distritos/:code/stats
   * Estatísticas detalhadas de um distrito
   * Params: code - Código do distrito
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/distritos/:code/stats', (req, res) => geographicController.getDistritoStats(req, res));
  
  // ========== BAIRROS ==========
  
  /**
   * GET /api/bairros
   * Listar bairros
   * Query params: distrito (opcional) - Filtrar por distrito
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/bairros', (req, res) => geographicController.getBairros(req, res));
  
  // ========== UNIDADES DE SAÚDE ==========
  
  /**
   * GET /api/unidades-saude
   * Listar unidades de saúde
   * Query params: distrito, tipo, bairro (opcionais)
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/unidades-saude', (req, res) => geographicController.getUnidadesSaude(req, res));
  
  /**
   * GET /api/unidades-saude/por-distrito
   * Agrupar unidades de saúde por distrito
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/unidades-saude/por-distrito', (req, res) => geographicController.getUnidadesSaudeByDistrito(req, res));
  
  /**
   * GET /api/unidades-saude/por-bairro
   * Agrupar unidades de saúde por bairro
   * Query params: distrito (opcional) - Filtrar por distrito
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/unidades-saude/por-bairro', (req, res) => geographicController.getUnidadesSaudeByBairro(req, res));
  
  /**
   * GET /api/unidades-saude/por-tipo
   * Agrupar unidades de saúde por tipo
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/unidades-saude/por-tipo', (req, res) => geographicController.getUnidadesSaudeByTipo(req, res));
  
  // ========== SAÚDE ==========
  
  /**
   * GET /api/saude/manifestacoes
   * Manifestações relacionadas a saúde
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/saude/manifestacoes', (req, res) => geographicController.getSaudeManifestacoes(req, res));
  
  /**
   * GET /api/saude/por-distrito
   * Manifestações de saúde agrupadas por distrito
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/saude/por-distrito', (req, res) => geographicController.getSaudePorDistrito(req, res));
  
  /**
   * GET /api/saude/por-tema
   * Manifestações de saúde agrupadas por tema
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/saude/por-tema', (req, res) => geographicController.getSaudePorTema(req, res));
  
  /**
   * GET /api/saude/por-unidade
   * Manifestações de saúde agrupadas por unidade
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/saude/por-unidade', (req, res) => geographicController.getSaudePorUnidade(req, res));
  
  // ========== DEBUG ==========
  
  /**
   * GET /api/debug/district-mapping
   * Testar mapeamento de endereço para distrito
   * Query params: endereco (obrigatório)
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.get('/debug/district-mapping', (req, res) => geographicController.debugDistrictMapping(req, res));
  
  /**
   * POST /api/debug/district-mapping-batch
   * Testar mapeamento de múltiplos endereços
   * Body: { enderecos: string[] }
   * REFATORAÇÃO: Mongoose (sem prisma)
   */
  router.post('/debug/district-mapping-batch', (req, res) => geographicController.debugDistrictMappingBatch(req, res));
  
  return router;
}

