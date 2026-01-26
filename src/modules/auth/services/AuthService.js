/**
 * AuthService
 * 
 * Contém toda lógica de negócio de autenticação
 * NÃO acessa HTTP nem Express
 * NÃO acessa MongoDB diretamente (usa repository)
 */

import bcrypt from 'bcrypt';
import { UserRepository } from '../repositories/UserRepository.js';
import { 
  ValidationError, 
  ConflictError, 
  UnauthorizedError 
} from '../../../shared/errors/AppError.js';
import { 
  validateRequiredString, 
  validateEmail 
} from '../../../shared/utils/validation.js';

export class AuthService {
  constructor() {
    this.repository = new UserRepository();
  }

  /**
   * Registrar novo usuário
   */
  async register(userData) {
    // Validações obrigatórias
    this.validateRegistrationData(userData);

    // Verificar duplicidades
    await this.checkDuplicates(userData);

    // Validar senha
    this.validatePassword(userData.password);

    // Hash da senha
    const hashedPassword = await bcrypt.hash(userData.password, 12);

    // Validar data de nascimento
    const dataNasc = this.validateDateOfBirth(userData.dataNascimento);

    // Criar usuário
    const newUser = await this.repository.create({
      username: userData.username.toLowerCase().trim(),
      password: hashedPassword,
      nomeCompleto: userData.nomeCompleto.trim(),
      dataNascimento: dataNasc,
      matriculaPrefeitura: userData.matriculaPrefeitura.trim().toUpperCase(),
      email: userData.email.toLowerCase().trim(),
      telefone: userData.telefone.trim(),
      cargo: userData.cargo.trim(),
      role: userData.role || 'viewer'
    });

    // Retornar usuário sem senha
    return this.sanitizeUser(newUser);
  }

  /**
   * Autenticar usuário
   */
  async login(username, password) {
    // Validações básicas
    validateRequiredString(username, 'Username');
    validateRequiredString(password, 'Senha');

    // Buscar usuário
    const user = await this.repository.findByUsername(username.toLowerCase());
    if (!user) {
      throw new UnauthorizedError('Usuário ou senha inválidos');
    }

    // Verificar senha
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      throw new UnauthorizedError('Usuário ou senha inválidos');
    }

    // Atualizar último login
    await this.repository.updateLastLogin(user._id);

    // Retornar usuário sanitizado
    return this.sanitizeUser(user);
  }

  /**
   * Obter usuário atual por ID
   */
  async getCurrentUser(userId) {
    const user = await this.repository.findByIdWithFields(userId);
    if (!user) {
      throw new UnauthorizedError('Usuário não encontrado');
    }
    return user;
  }

  /**
   * Validar dados de registro
   */
  validateRegistrationData(userData) {
    const requiredFields = [
      'username',
      'password', 
      'nomeCompleto',
      'dataNascimento',
      'matriculaPrefeitura',
      'email',
      'telefone',
      'cargo'
    ];

    for (const field of requiredFields) {
      validateRequiredString(userData[field], field);
    }

    // Validar email
    validateEmail(userData.email);

    // Validar formato do username
    if (userData.username.length < 3) {
      throw new ValidationError('Username deve ter pelo menos 3 caracteres');
    }

    if (!/^[a-zA-Z0-9_]+$/.test(userData.username)) {
      throw new ValidationError('Username deve conter apenas letras, números e underscore');
    }
  }

  /**
   * Verificar duplicidades
   */
  async checkDuplicates(userData) {
    const [usernameExists, emailExists, matriculaExists] = await Promise.all([
      this.repository.usernameExists(userData.username),
      this.repository.emailExists(userData.email),
      this.repository.matriculaExists(userData.matriculaPrefeitura)
    ]);

    if (usernameExists) {
      throw new ConflictError('Usuário já cadastrado');
    }

    if (emailExists) {
      throw new ConflictError('Email já cadastrado');
    }

    if (matriculaExists) {
      throw new ConflictError('Matrícula já cadastrada');
    }
  }

  /**
   * Validar senha
   */
  validatePassword(password) {
    if (password.length < 8) {
      throw new ValidationError('Senha deve ter pelo menos 8 caracteres');
    }

    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(password)) {
      throw new ValidationError('Senha deve conter maiúsculas, minúsculas, números e caracteres especiais');
    }

    // Não permitir senhas comuns
    const commonPasswords = ['password', '123456', 'senha123', 'admin123'];
    if (commonPasswords.includes(password.toLowerCase())) {
      throw new ValidationError('Senha muito comum. Escolha uma senha mais segura.');
    }
  }

  /**
   * Validar data de nascimento
   */
  validateDateOfBirth(dataNasc) {
    const dataNascObj = new Date(dataNasc);
    
    if (isNaN(dataNascObj.getTime())) {
      throw new ValidationError('Data de nascimento inválida');
    }

    // Verificar se não é uma data futura
    const hoje = new Date();
    if (dataNascObj > hoje) {
      throw new ValidationError('Data de nascimento não pode ser futura');
    }

    // Verificar se não é muito antiga (mais de 120 anos)
    const dataMinima = new Date();
    dataMinima.setFullYear(dataMinima.getFullYear() - 120);
    if (dataNascObj < dataMinima) {
      throw new ValidationError('Data de nascimento inválida');
    }

    return dataNascObj;
  }

  /**
   * Sanitizar usuário (remover campos sensíveis)
   */
  sanitizeUser(user) {
    const userObj = user.toObject ? user.toObject() : user;
    const { password, __v, ...sanitized } = userObj;
    
    return {
      id: sanitized._id?.toString(),
      username: sanitized.username,
      nomeCompleto: sanitized.nomeCompleto,
      email: sanitized.email,
      role: sanitized.role || 'viewer',
      createdAt: sanitized.createdAt,
      lastLogin: sanitized.lastLogin
    };
  }

  /**
   * Verificar se usuário existe
   */
  async userExists(userId) {
    const user = await this.repository.findById(userId);
    return !!user;
  }

  /**
   * Obter estatísticas de usuários
   */
  async getStats() {
    const totalUsers = await this.repository.countByCriteria();
    const activeUsers = await this.repository.countByCriteria({ 
      lastLogin: { $exists: true, $ne: null } 
    });
    
    return {
      total: totalUsers,
      active: activeUsers,
      inactive: totalUsers - activeUsers
    };
  }
}
