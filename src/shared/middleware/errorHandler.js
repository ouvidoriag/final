/**
 * Middleware Global de Tratamento de Erros
 * 
 * Centraliza todo o tratamento de erros da aplicação
 * Substitui 160+ res.status espalhados pelos controllers
 */

import { logger } from '../../utils/logger.js';
import { AppError } from '../errors/AppError.js';

export const globalErrorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log completo para debugging
  logger.error('Error occurred:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    body: req.body,
    params: req.params,
    query: req.query,
    timestamp: new Date().toISOString()
  });

  // Erro de validação do Mongoose
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map(val => val.message)
      .join(', ');
    error = new AppError(message, 400);
  }

  // Erro de duplicação do MongoDB (código 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    const message = `Registro duplicado: ${field} '${value}' já existe`;
    error = new AppError(message, 409);
  }

  // Erro de cast do Mongoose (ID inválido)
  if (err.name === 'CastError') {
    const message = 'Recurso não encontrado';
    error = new AppError(message, 404);
  }

  // Erro de JWT expirado
  if (err.name === 'TokenExpiredError') {
    const message = 'Sessão expirada';
    error = new AppError(message, 401);
  }

  // Erro de JWT inválido
  if (err.name === 'JsonWebTokenError') {
    const message = 'Token inválido';
    error = new AppError(message, 401);
  }

  // Erro de validação de dados
  if (err.name === 'BSONError' || err.name === 'MongoError') {
    const message = 'Dados inválidos';
    error = new AppError(message, 400);
  }

  // Resposta padronizada
  const response = {
    success: false,
    error: {
      message: error.message || 'Erro interno do servidor',
      code: error.statusCode || 500
    },
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method
  };

  // Em desenvolvimento, incluir stack trace
  if (process.env.NODE_ENV === 'development') {
    response.error.stack = error.stack;
    response.error.details = {
      body: req.body,
      params: req.params,
      query: req.query
    };
  }

  res.status(error.statusCode || 500).json(response);
};

// Wrapper para capturar erros assíncronos automaticamente
export const catchAsync = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Handler para erros fora do Express
export const setupGlobalErrorHandlers = () => {
  // Unhandled Promise Rejections
  process.on('unhandledRejection', (err, promise) => {
    logger.error('Unhandled Rejection:', {
      error: err.message,
      stack: err.stack,
      promise: promise.toString()
    });
    
    // Em produção, fechar gracefulmente
    if (process.env.NODE_ENV === 'production') {
      logger.info('Shutting down gracefully due to unhandled rejection');
      process.exit(1);
    }
  });

  // Uncaught Exceptions
  process.on('uncaughtException', (err) => {
    logger.error('Uncaught Exception:', {
      error: err.message,
      stack: err.stack
    });
    
    // Em produção, fechar gracefulmente
    if (process.env.NODE_ENV === 'production') {
      logger.info('Shutting down gracefully due to uncaught exception');
      process.exit(1);
    }
  });

  // Warning de depreciação
  process.on('warning', (warning) => {
    logger.warn('Deprecation Warning:', {
      name: warning.name,
      message: warning.message,
      stack: warning.stack
    });
  });
};
