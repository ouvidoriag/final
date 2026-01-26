/**
 * EXEMPLO DE CONTROLLER REFACTORADO
 * 
 * Demonstração do novo padrão com sistema de erros unificado
 * Substitui try/catch manual por throw + catchAsync
 */

import { catchAsync } from '../../shared/middleware/errorHandler.js';
import { 
  ValidationError, 
  NotFoundError, 
  UnauthorizedError 
} from '../../shared/errors/AppError.js';
import { 
  validateObjectId, 
  validateRequiredString 
} from '../../shared/utils/validation.js';
import Record from '../../models/Record.model.js';

/**
 * ANTES - Código antigo com try/catch manual
 */
export const getRecordOld = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    
    const record = await Record.findById(id);
    if (!record) {
      return res.status(404).json({ error: 'Registro não encontrado' });
    }
    
    if (!req.user || !req.user.isAdmin) {
      return res.status(401).json({ error: 'Não autorizado' });
    }
    
    res.json(record);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro interno' });
  }
};

/**
 * DEPOIS - Código refatorado com novo padrão
 */
export const getRecord = catchAsync(async (req, res) => {
  // Validação usando utilitários
  const id = validateObjectId(req.params.id, 'ID do registro');
  
  // Verificação de permissão
  if (!req.user || !req.user.isAdmin) {
    throw new UnauthorizedError('Apenas administradores podem visualizar registros');
  }
  
  // Busca no banco
  const record = await Record.findById(id);
  if (!record) {
    throw new NotFoundError('Registro');
  }
  
  // Resposta padronizada
  res.json({
    success: true,
    data: record
  });
});

/**
 * Outro exemplo: criar registro
 */
export const createRecord = catchAsync(async (req, res) => {
  // Validação dos dados de entrada
  const { titulo, descricao, secretaria } = req.body;
  
  validateRequiredString(titulo, 'Título');
  validateRequiredString(descricao, 'Descrição');
  validateRequiredString(secretaria, 'Secretaria');
  
  // Criação do registro
  const record = await Record.create({
    titulo,
    descricao,
    secretaria,
    criadoPor: req.user.id
  });
  
  // Resposta padronizada
  res.status(201).json({
    success: true,
    data: record,
    message: 'Registro criado com sucesso'
  });
});

/**
 * Exemplo: listar com filtros
 */
export const listRecords = catchAsync(async (req, res) => {
  const { 
    page = 1, 
    limit = 10, 
    secretaria, 
    status 
  } = req.query;
  
  // Validação de paginação
  const validatedPage = Math.max(1, Number(page) || 1);
  const validatedLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (validatedPage - 1) * validatedLimit;
  
  // Construção do filtro
  const filter = {};
  if (secretaria) filter.secretaria = secretaria;
  if (status) filter.status = status;
  
  // Busca paginada
  const [records, total] = await Promise.all([
    Record.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(validatedLimit)
      .lean(),
    Record.countDocuments(filter)
  ]);
  
  // Resposta padronizada com metadados
  res.json({
    success: true,
    data: records,
    meta: {
      page: validatedPage,
      limit: validatedLimit,
      total,
      pages: Math.ceil(total / validatedLimit),
      hasNext: validatedPage * validatedLimit < total,
      hasPrev: validatedPage > 1
    }
  });
});

/**
 * Exemplo: atualizar registro
 */
export const updateRecord = catchAsync(async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  // Validação
  validateObjectId(id, 'ID do registro');
  
  // Remover campos que não podem ser atualizados
  delete updates._id;
  delete updates.createdAt;
  delete updates.criadoPor;
  
  // Atualização
  const record = await Record.findByIdAndUpdate(
    id,
    { ...updates, atualizadoEm: new Date() },
    { new: true, runValidators: true }
  );
  
  if (!record) {
    throw new NotFoundError('Registro');
  }
  
  res.json({
    success: true,
    data: record,
    message: 'Registro atualizado com sucesso'
  });
});

/**
 * Exemplo: deletar registro
 */
export const deleteRecord = catchAsync(async (req, res) => {
  const { id } = req.params;
  
  validateObjectId(id, 'ID do registro');
  
  const record = await Record.findByIdAndDelete(id);
  if (!record) {
    throw new NotFoundError('Registro');
  }
  
  res.json({
    success: true,
    message: 'Registro deletado com sucesso'
  });
});
