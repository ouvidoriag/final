/**
 * Chat Repository
 * 
 * Responsável apenas por operações com o banco de dados
 * NÃO contém lógica de negócio
 */

import ChatMessage from '../../../models/ChatMessage.model.js';

export class ChatRepository {
  /**
   * Buscar mensagens por ID da sessão
   */
  async findBySessionId(sessionId) {
    return ChatMessage.find({ sessionId })
      .sort({ timestamp: 1 })
      .lean();
  }

  /**
   * Criar nova mensagem
   */
  async create(messageData) {
    const message = new ChatMessage(messageData);
    return message.save();
  }

  /**
   * Buscar mensagem específica
   */
  async findById(id) {
    return ChatMessage.findById(id).lean();
  }

  /**
   * Atualizar mensagem
   */
  async update(id, updateData) {
    return ChatMessage.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).lean();
  }

  /**
   * Deletar mensagem
   */
  async delete(id) {
    return ChatMessage.findByIdAndDelete(id);
  }

  /**
   * Contar mensagens da sessão
   */
  async countBySessionId(sessionId) {
    return ChatMessage.countDocuments({ sessionId });
  }

  /**
   * Limpar sessões antigas
   */
  async deleteOldSessions(daysOld = 1) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await ChatMessage.deleteMany({
      timestamp: { $lt: cutoffDate }
    });

    return result.deletedCount;
  }

  /**
   * Buscar sessões ativas recentes
   */
  async findActiveSessions(hours = 24) {
    const cutoffDate = new Date();
    cutoffDate.setHours(cutoffDate.getHours() - hours);

    const sessions = await ChatMessage.aggregate([
      {
        $match: {
          timestamp: { $gte: cutoffDate }
        }
      },
      {
        $group: {
          _id: '$sessionId',
          lastMessage: { $max: '$timestamp' },
          messageCount: { $sum: 1 },
          firstMessage: { $min: '$timestamp' }
        }
      },
      {
        $sort: { lastMessage: -1 }
      },
      {
        $project: {
          sessionId: '$_id',
          lastMessage: 1,
          messageCount: 1,
          firstMessage: 1,
          duration: {
            $subtract: ['$lastMessage', '$firstMessage']
          }
        }
      }
    ]);

    return sessions;
  }

  /**
   * Buscar estatísticas do chat
   */
  async getStats() {
    const stats = await ChatMessage.aggregate([
      {
        $group: {
          _id: null,
          totalMessages: { $sum: 1 },
          totalSessions: { $addToSet: '$sessionId' },
          avgMessagesPerSession: { $avg: { $size: { $ifNull: ['$messages', []] } } }
        }
      },
      {
        $project: {
          totalMessages: 1,
          totalSessions: { $size: '$totalSessions' },
          avgMessagesPerSession: { $round: ['$avgMessagesPerSession', 2] }
        }
      }
    ]);

    return stats[0] || {
      totalMessages: 0,
      totalSessions: 0,
      avgMessagesPerSession: 0
    };
  }
}
