/**
 * Utilitários de Validação
 * 
 * Funções reutilizáveis para validação de dados
 * Substitui validações duplicadas nos controllers
 */

import mongoose from 'mongoose';
import { ValidationError } from '../errors/AppError.js';

/**
 * Valida se um ID MongoDB é válido
 */
export const validateObjectId = (id, fieldName = 'ID') => {
  if (!id) {
    throw new ValidationError(`${fieldName} é obrigatório`);
  }
  
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ValidationError(`${fieldName} inválido`);
  }
  
  return id;
};

/**
 * Valida se uma string não está vazia
 */
export const validateRequiredString = (value, fieldName) => {
  if (!value || typeof value !== 'string' || value.trim() === '') {
    throw new ValidationError(`${fieldName} é obrigatório`);
  }
  
  return value.trim();
};

/**
 * Valida se um email está em formato válido
 */
export const validateEmail = (email, fieldName = 'Email') => {
  if (!email) {
    throw new ValidationError(`${fieldName} é obrigatório`);
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new ValidationError(`${fieldName} inválido`);
  }
  
  return email.toLowerCase().trim();
};

/**
 * Valida se um número está em um range
 */
export const validateNumberRange = (value, fieldName, min, max) => {
  if (value === undefined || value === null) {
    throw new ValidationError(`${fieldName} é obrigatório`);
  }
  
  const num = Number(value);
  if (isNaN(num)) {
    throw new ValidationError(`${fieldName} deve ser um número`);
  }
  
  if (min !== undefined && num < min) {
    throw new ValidationError(`${fieldName} deve ser maior ou igual a ${min}`);
  }
  
  if (max !== undefined && num > max) {
    throw new ValidationError(`${fieldName} deve ser menor ou igual a ${max}`);
  }
  
  return num;
};

/**
 * Valida se uma data é válida
 */
export const validateDate = (date, fieldName = 'Data') => {
  if (!date) {
    throw new ValidationError(`${fieldName} é obrigatória`);
  }
  
  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) {
    throw new ValidationError(`${fieldName} inválida`);
  }
  
  return parsedDate;
};

/**
 * Valida se um array tem elementos obrigatórios
 */
export const validateArray = (array, fieldName, minLength = 1, maxLength = Infinity) => {
  if (!Array.isArray(array)) {
    throw new ValidationError(`${fieldName} deve ser um array`);
  }
  
  if (array.length < minLength) {
    throw new ValidationError(`${fieldName} deve ter pelo menos ${minLength} elemento(s)`);
  }
  
  if (array.length > maxLength) {
    throw new ValidationError(`${fieldName} deve ter no máximo ${maxLength} elemento(s)`);
  }
  
  return array;
};

/**
 * Valida se um valor está em uma lista de opções
 */
export const validateEnum = (value, fieldName, allowedValues) => {
  if (!allowedValues.includes(value)) {
    throw new ValidationError(`${fieldName} deve ser um dos seguintes valores: ${allowedValues.join(', ')}`);
  }
  
  return value;
};

/**
 * Valida filtros de busca
 */
export const validateFilters = (filters, allowedFields) => {
  if (!filters || typeof filters !== 'object') {
    return {};
  }
  
  const validatedFilters = {};
  
  for (const [key, value] of Object.entries(filters)) {
    if (allowedFields.includes(key)) {
      validatedFilters[key] = value;
    }
  }
  
  return validatedFilters;
};

/**
 * Valida paginação
 */
export const validatePagination = (page = 1, limit = 10) => {
  const validatedPage = Math.max(1, Number(page) || 1);
  const validatedLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  
  return {
    page: validatedPage,
    limit: validatedLimit,
    skip: (validatedPage - 1) * validatedLimit
  };
};

/**
 * Sanitiza string para evitar XSS
 */
export const sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  
  return str
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim();
};

/**
 * Valida UUID v4
 */
export const validateUUID = (uuid, fieldName = 'UUID') => {
  if (!uuid) {
    throw new ValidationError(`${fieldName} é obrigatório`);
  }
  
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(uuid)) {
    throw new ValidationError(`${fieldName} inválido`);
  }
  
  return uuid;
};
