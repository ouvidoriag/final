/**
 * UserRepository
 * 
 * Acesso exclusivo ao MongoDB para dados de usuários
 * NÃO contém lógica de negócio
 */

import User from '../../../models/User.model.js';

export class UserRepository {
  /**
   * Buscar usuário por username
   */
  async findByUsername(username) {
    return User.findOne({ username: username.toLowerCase() }).lean();
  }

  /**
   * Buscar usuário por email
   */
  async findByEmail(email) {
    return User.findOne({ email: email.toLowerCase() }).lean();
  }

  /**
   * Buscar usuário por matrícula
   */
  async findByMatricula(matricula) {
    return User.findOne({ matriculaPrefeitura: matricula.toUpperCase() }).lean();
  }

  /**
   * Buscar usuário por ID
   */
  async findById(id) {
    return User.findById(id).lean();
  }

  /**
   * Criar novo usuário
   */
  async create(userData) {
    const user = new User(userData);
    return user.save();
  }

  /**
   * Atualizar último login
   */
  async updateLastLogin(id) {
    return User.findByIdAndUpdate(
      id,
      { lastLogin: new Date() },
      { new: true }
    ).lean();
  }

  /**
   * Verificar se username existe
   */
  async usernameExists(username) {
    const count = await User.countDocuments({ 
      username: username.toLowerCase() 
    });
    return count > 0;
  }

  /**
   * Verificar se email existe
   */
  async emailExists(email) {
    const count = await User.countDocuments({ 
      email: email.toLowerCase() 
    });
    return count > 0;
  }

  /**
   * Verificar se matrícula existe
   */
  async matriculaExists(matricula) {
    const count = await User.countDocuments({ 
      matriculaPrefeitura: matricula.toUpperCase() 
    });
    return count > 0;
  }

  /**
   * Buscar usuário com campos específicos
   */
  async findByIdWithFields(id, fields = '_id username role createdAt') {
    return User.findById(id).select(fields).lean();
  }

  /**
   * Contar usuários por critério
   */
  async countByCriteria(criteria = {}) {
    return User.countDocuments(criteria);
  }
}
