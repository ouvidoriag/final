/**
 * Chat Routes
 * 
 * Definição das rotas HTTP do módulo chat
 * Apenas configuração do Express
 */

import { Router } from 'express';
import {
  sendMessage,
  getHistory,
  getActiveSessions,
  getStats,
  exportSession,
  cleanupSessions,
  healthCheck,
  createSession,
  deleteSession
} from '../controllers/ChatController.js';
import { requireAuth, requireRole } from '../../../api/middleware/authMiddleware.js';

const router = Router();

// Rotas públicas (com rate limiting)
router.post('/message', sendMessage); // Rate limiting será aplicado no server.js
router.get('/history', getHistory);
router.post('/session', createSession);
router.get('/health', healthCheck);

// Rotas protegidas (requer autenticação)
router.use(requireAuth);

// Rotas de admin apenas
router.use('/admin', requireRole('admin'));
router.get('/admin/sessions', getActiveSessions);
router.get('/admin/stats', getStats);
router.delete('/admin/cleanup', cleanupSessions);
router.get('/admin/export/:sessionId', exportSession);
router.delete('/admin/session/:sessionId', deleteSession);

export default router;
