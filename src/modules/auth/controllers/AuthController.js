/**
 * AuthController
 * 
 * Responsável apenas por HTTP (request/response)
 * NÃO contém lógica de negócio
 * NÃO contém criptografia
 */

import { catchAsync } from '../../../shared/middleware/errorHandler.js';
import { AuthService } from '../services/AuthService.js';

const authService = new AuthService();

/**
 * POST /api/auth/register
 * Registra um novo usuário
 */
export const register = catchAsync(async (req, res) => {
  const user = await authService.register(req.body);

  res.status(201).json({
    success: true,
    message: 'Usuário cadastrado com sucesso',
    data: { user }
  });
});

/**
 * POST /api/auth/login
 * Autentica um usuário
 */
export const login = catchAsync(async (req, res) => {
  const { username, password } = req.body;

  const user = await authService.login(username, password);

  // Criar sessão (única responsabilidade do controller)
  req.session.userId = user.id;
  req.session.username = user.username;
  req.session.role = user.role || 'viewer';
  req.session.isAuthenticated = true;

  // Salvar sessão explicitamente
  req.session.save((err) => {
    if (err) {
      console.error('Erro ao salvar sessão:', err);
      return res.status(500).json({
        success: false,
        message: 'Erro ao criar sessão'
      });
    }

    res.json({
      success: true,
      message: 'Login realizado com sucesso',
      data: { user }
    });
  });
});

/**
 * POST /api/auth/logout
 * Encerra a sessão do usuário
 */
export const logout = catchAsync(async (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Erro ao destruir sessão:', err);
      return res.status(500).json({
        success: false,
        message: 'Erro ao fazer logout'
      });
    }

    res.clearCookie('ouvidoria.sid');
    res.json({
      success: true,
      message: 'Logout realizado com sucesso'
    });
  });
});

/**
 * GET /api/auth/me
 * Retorna informações do usuário autenticado
 */
export const getCurrentUser = catchAsync(async (req, res) => {
  // Verificar se está autenticado
  if (!req.session || !req.session.isAuthenticated) {
    return res.status(401).json({
      success: false,
      message: 'Não autenticado'
    });
  }

  const user = await authService.getCurrentUser(req.session.userId);

  res.json({
    success: true,
    data: { user }
  });
});
