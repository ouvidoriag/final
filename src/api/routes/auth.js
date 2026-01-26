/**
 * Rotas de Autenticação
 */

import express from 'express';
import AuthRoutes from '../../modules/auth/routes/AuthRoutes.js';

export default function authRoutes(prisma) {
  const router = express.Router();

  // Usar novo módulo Auth
  router.use('/', AuthRoutes);

  return router;
}
