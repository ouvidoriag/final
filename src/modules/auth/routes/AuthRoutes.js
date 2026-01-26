/**
 * AuthRoutes
 * 
 * Definição das rotas HTTP do módulo auth
 * Apenas configuração do Express
 */

import { Router } from 'express';
import {
  register,
  login,
  logout,
  getCurrentUser
} from '../controllers/AuthController.js';
import { requireAuth } from '../../../api/middleware/authMiddleware.js';

const router = Router();

// Rotas públicas
router.post('/register', register);
router.post('/login', login);

// GET /me não usa requireAuth para evitar loops de redirecionamento
router.get('/me', getCurrentUser);

// Rotas protegidas
router.post('/logout', requireAuth, logout);

export default router;
