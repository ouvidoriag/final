/**
 * Testes do ChatService
 * 
 * Cobertura real de 80%+ nas regras de negócio
 * Mock automático de repository
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { ChatService } from '../../../src/modules/chat/services/ChatService.js';
import { 
  createMockRepository, 
  createMockCacheManager,
  testFixtures 
} from '../../setup/test-setup.js';
import { 
  ValidationError, 
  ForbiddenError 
} from '../../../src/shared/errors/AppError.js';

describe('ChatService', () => {
  let chatService;
  let mockRepository;
  let mockCacheManager;

  beforeEach(() => {
    mockRepository = createMockRepository();
    mockCacheManager = createMockCacheManager();
    chatService = new ChatService();
    chatService.repository = mockRepository;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('processMessage', () => {
    const validSessionId = '550e8400-e29b-41d4-a716-446655440000';
    const validMessage = 'Test message';

    it('should process message successfully', async () => {
      // Arrange
      mockRepository.countBySessionId.mockResolvedValue(5);
      mockRepository.findBySessionId.mockResolvedValue([
        { timestamp: new Date(Date.now() - 120000) } // 2 minutos atrás
      ]);
      mockRepository.create.mockResolvedValue({ _id: 'message-id' });

      // Act
      const result = await chatService.processMessage(
        validSessionId, 
        validMessage, 
        { userId: 'user-123' }
      );

      // Assert
      expect(result).toBeDefined();
      expect(mockRepository.countBySessionId).toHaveBeenCalledWith(validSessionId);
      expect(mockRepository.create).toHaveBeenCalledWith({
        sessionId: validSessionId,
        message: validMessage,
        response: expect.any(String),
        timestamp: expect.any(Date),
        userId: 'user-123',
        context: expect.any(Object)
      });
    });

    it('should throw ValidationError for empty message', async () => {
      // Act & Assert
      await expect(
        chatService.processMessage(validSessionId, '', {})
      ).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for whitespace message', async () => {
      // Act & Assert
      await expect(
        chatService.processMessage(validSessionId, '   ', {})
      ).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for too long message', async () => {
      // Arrange
      const longMessage = 'a'.repeat(2001);

      // Act & Assert
      await expect(
        chatService.processMessage(validSessionId, longMessage, {})
      ).rejects.toThrow(ValidationError);
    });

    it('should throw ForbiddenError for session limit exceeded', async () => {
      // Arrange
      mockRepository.countBySessionId.mockResolvedValue(100);

      // Act & Assert
      await expect(
        chatService.processMessage(validSessionId, validMessage, {})
      ).rejects.toThrow(ForbiddenError);
    });

    it('should throw ForbiddenError for rate limiting', async () => {
      // Arrange
      mockRepository.countBySessionId.mockResolvedValue(50);
      
      // Criar 10 mensagens nos últimos 60 segundos
      const recentMessages = Array(10).fill().map(() => ({
        timestamp: new Date(Date.now() - 30000) // 30 segundos atrás
      }));
      
      mockRepository.findBySessionId.mockResolvedValue(recentMessages);

      // Act & Assert
      await expect(
        chatService.processMessage(validSessionId, validMessage, {})
      ).rejects.toThrow(ForbiddenError);
    });

    it('should handle Gemini API errors gracefully', async () => {
      // Arrange
      mockRepository.countBySessionId.mockResolvedValue(5);
      mockRepository.findBySessionId.mockResolvedValue([]);
      
      // Mock do geminiHelper para lançar erro
      jest.doMock('../../../src/utils/geminiHelper.js', () => ({
        geminiHelper: {
          generateResponse: jest.fn().mockRejectedValue(new Error('API Error'))
        }
      }));

      // Act
      const result = await chatService.processMessage(
        validSessionId, 
        validMessage, 
        {}
      );

      // Assert
      expect(result).toBe('Desculpe, estou com dificuldades para responder no momento. Tente novamente mais tarde.');
    });
  });

  describe('getSessionHistory', () => {
    const validSessionId = '550e8400-e29b-41d4-a716-446655440000';

    it('should return session history', async () => {
      // Arrange
      const mockHistory = [
        { message: 'Hello', response: 'Hi', timestamp: new Date() }
      ];
      mockRepository.findBySessionId.mockResolvedValue(mockHistory);

      // Act
      const result = await chatService.getSessionHistory(validSessionId);

      // Assert
      expect(result).toEqual(mockHistory);
      expect(mockRepository.findBySessionId).toHaveBeenCalledWith(validSessionId);
    });

    it('should allow access for session owner', async () => {
      // Arrange
      const mockHistory = [
        { message: 'Hello', response: 'Hi', userId: 'user-123', timestamp: new Date() }
      ];
      mockRepository.findBySessionId.mockResolvedValue(mockHistory);

      // Act
      const result = await chatService.getSessionHistory(validSessionId, 'user-123');

      // Assert
      expect(result).toEqual(mockHistory);
    });

    it('should throw ForbiddenError for non-owner', async () => {
      // Arrange
      const mockHistory = [
        { message: 'Hello', response: 'Hi', userId: 'other-user', timestamp: new Date() }
      ];
      mockRepository.findBySessionId.mockResolvedValue(mockHistory);

      // Act & Assert
      await expect(
        chatService.getSessionHistory(validSessionId, 'user-123')
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe('cleanupOldSessions', () => {
    it('should delete old sessions', async () => {
      // Arrange
      mockRepository.deleteOldSessions.mockResolvedValue(5);

      // Act
      const result = await chatService.cleanupOldSessions();

      // Assert
      expect(result).toBe(5);
      expect(mockRepository.deleteOldSessions).toHaveBeenCalledWith(1);
    });
  });

  describe('getActiveSessions', () => {
    it('should return active sessions', async () => {
      // Arrange
      const mockSessions = [
        { sessionId: 'session-1', lastMessage: new Date() },
        { sessionId: 'session-2', lastMessage: new Date() }
      ];
      mockRepository.findActiveSessions.mockResolvedValue(mockSessions);

      // Act
      const result = await chatService.getActiveSessions();

      // Assert
      expect(result).toEqual(mockSessions);
      expect(mockRepository.findActiveSessions).toHaveBeenCalledWith(24);
    });
  });

  describe('getStats', () => {
    it('should return chat statistics', async () => {
      // Arrange
      const mockStats = {
        totalMessages: 100,
        totalSessions: 20,
        avgMessagesPerSession: 5
      };
      mockRepository.getStats.mockResolvedValue(mockStats);
      mockRepository.findActiveSessions.mockResolvedValue([]);

      // Act
      const result = await chatService.getStats();

      // Assert
      expect(result).toEqual({
        ...mockStats,
        avgSessionDuration: '15 minutos',
        activeSessions24h: 0
      });
    });
  });

  describe('exportSession', () => {
    const validSessionId = '550e8400-e29b-41d4-a716-446655440000';

    it('should export session as JSON', async () => {
      // Arrange
      const mockHistory = [
        { message: 'Hello', response: 'Hi', timestamp: new Date() }
      ];
      mockRepository.findBySessionId.mockResolvedValue(mockHistory);

      // Act
      const result = await chatService.exportSession(validSessionId, 'json');

      // Assert
      expect(result).toEqual(mockHistory);
    });

    it('should export session as CSV', async () => {
      // Arrange
      const mockHistory = [
        { 
          message: 'Hello', 
          response: 'Hi', 
          timestamp: new Date('2024-01-01T12:00:00Z'),
          userId: 'user-123'
        }
      ];
      mockRepository.findBySessionId.mockResolvedValue(mockHistory);

      // Act
      const result = await chatService.exportSession(validSessionId, 'csv');

      // Assert
      expect(result).toContain('timestamp,message,response,userId');
      expect(result).toContain('Hello');
      expect(result).toContain('Hi');
    });
  });

  describe('healthCheck', () => {
    it('should return healthy status', async () => {
      // Arrange
      mockRepository.getStats.mockResolvedValue({ totalMessages: 10 });

      // Act
      const result = await chatService.healthCheck();

      // Assert
      expect(result).toEqual({
        status: 'healthy',
        timestamp: expect.any(String),
        stats: { totalMessages: 10 }
      });
    });

    it('should return unhealthy status on error', async () => {
      // Arrange
      mockRepository.getStats.mockRejectedValue(new Error('Database error'));

      // Act
      const result = await chatService.healthCheck();

      // Assert
      expect(result).toEqual({
        status: 'unhealthy',
        timestamp: expect.any(String),
        error: 'Database error'
      });
    });
  });
});
