/**
 * Testes do AuthService
 * 
 * Cobertura de segurança e lógica de negócio
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { AuthService } from '../../../src/modules/auth/services/AuthService.js';
import { 
  createMockRepository, 
  testFixtures 
} from '../../setup/test-setup.js';
import { 
  ValidationError, 
  ConflictError, 
  UnauthorizedError 
} from '../../../src/shared/errors/AppError.js';

describe('AuthService', () => {
  let authService;
  let mockRepository;

  beforeEach(() => {
    mockRepository = createMockRepository();
    authService = new AuthService();
    authService.repository = mockRepository;
  });

  describe('register', () => {
    const validUserData = {
      username: 'testuser',
      password: 'Test@123',
      nomeCompleto: 'Test User',
      dataNascimento: '1990-01-01',
      matriculaPrefeitura: '123456',
      email: 'test@example.com',
      telefone: '21999999999',
      cargo: 'Analista'
    };

    it('should hash password correctly', async () => {
      // Arrange
      mockRepository.usernameExists.mockResolvedValue(false);
      mockRepository.emailExists.mockResolvedValue(false);
      mockRepository.matriculaExists.mockResolvedValue(false);
      mockRepository.create.mockResolvedValue({ _id: 'user-id' });

      // Act
      const result = await authService.register(validUserData);

      // Assert
      expect(mockRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          password: expect.not.toBe('Test@123') // Deve estar hashead
        })
      );
    });

    it('should throw ConflictError for existing username', async () => {
      // Arrange
      mockRepository.usernameExists.mockResolvedValue(true);

      // Act & Assert
      await expect(
        authService.register(validUserData)
      ).rejects.toThrow(ConflictError);
    });

    it('should throw ConflictError for existing email', async () => {
      // Arrange
      mockRepository.usernameExists.mockResolvedValue(false);
      mockRepository.emailExists.mockResolvedValue(true);

      // Act & Assert
      await expect(
        authService.register(validUserData)
      ).rejects.toThrow(ConflictError);
    });

    it('should throw ValidationError for weak password', async () => {
      // Arrange
      const weakPasswordData = {
        ...validUserData,
        password: '123'
      };

      // Act & Assert
      await expect(
        authService.register(weakPasswordData)
      ).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for invalid email', async () => {
      // Arrange
      const invalidEmailData = {
        ...validUserData,
        email: 'invalid-email'
      };

      // Act & Assert
      await expect(
        authService.register(invalidEmailData)
      ).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for future birth date', async () => {
      // Arrange
      const futureDateData = {
        ...validUserData,
        dataNascimento: '2050-01-01'
      };

      // Act & Assert
      await expect(
        authService.register(futureDateData)
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('login', () => {
    const mockUser = {
      _id: 'user-id',
      username: 'testuser',
      password: '$2b$12$hashedpassword',
      role: 'viewer'
    };

    it('should authenticate user with correct credentials', async () => {
      // Arrange
      mockRepository.findByUsername.mockResolvedValue(mockUser);
      jest.mock('bcrypt', () => ({
        compare: jest.fn().mockResolvedValue(true)
      }));
      const bcrypt = require('bcrypt');

      // Act
      const result = await authService.login('testuser', 'password');

      // Assert
      expect(bcrypt.compare).toHaveBeenCalledWith('password', mockUser.password);
      expect(result).toHaveProperty('username', 'testuser');
      expect(result).not.toHaveProperty('password');
    });

    it('should throw UnauthorizedError for non-existent user', async () => {
      // Arrange
      mockRepository.findByUsername.mockResolvedValue(null);

      // Act & Assert
      await expect(
        authService.login('nonexistent', 'password')
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for wrong password', async () => {
      // Arrange
      mockRepository.findByUsername.mockResolvedValue(mockUser);
      jest.mock('bcrypt', () => ({
        compare: jest.fn().mockResolvedValue(false)
      }));
      const bcrypt = require('bcrypt');

      // Act & Assert
      await expect(
        authService.login('testuser', 'wrongpassword')
      ).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('validatePassword', () => {
    it('should accept strong password', () => {
      // Act & Assert
      expect(() => {
        authService.validatePassword('Strong@123');
      }).not.toThrow();
    });

    it('should throw ValidationError for short password', () => {
      // Act & Assert
      expect(() => {
        authService.validatePassword('123');
      }).toThrow(ValidationError);
    });

    it('should throw ValidationError for password without uppercase', () => {
      // Act & Assert
      expect(() => {
        authService.validatePassword('lowercase@123');
      }).toThrow(ValidationError);
    });

    it('should throw ValidationError for password without lowercase', () => {
      // Act & Assert
      expect(() => {
        authService.validatePassword('UPPERCASE@123');
      }).toThrow(ValidationError);
    });

    it('should throw ValidationError for password without numbers', () => {
      // Act & Assert
      expect(() => {
        authService.validatePassword('NoNumbers@');
      }).toThrow(ValidationError);
    });

    it('should throw ValidationError for password without special chars', () => {
      // Act & Assert
      expect(() => {
        authService.validatePassword('NoSpecialChars123');
      }).toThrow(ValidationError);
    });

    it('should throw ValidationError for common passwords', () => {
      // Act & Assert
      expect(() => {
        authService.validatePassword('password');
      }).toThrow(ValidationError);
    });
  });

  describe('sanitizeUser', () => {
    it('should remove sensitive fields', () => {
      // Arrange
      const userWithSensitiveData = {
        _id: 'user-id',
        username: 'testuser',
        password: 'hashedpassword',
        __v: 0,
        email: 'test@example.com'
      };

      // Act
      const sanitized = authService.sanitizeUser(userWithSensitiveData);

      // Assert
      expect(sanitized).toHaveProperty('id', 'user-id');
      expect(sanitized).toHaveProperty('username', 'testuser');
      expect(sanitized).toHaveProperty('email', 'test@example.com');
      expect(sanitized).not.toHaveProperty('password');
      expect(sanitized).not.toHaveProperty('__v');
    });
  });

  describe('getCurrentUser', () => {
    it('should return user data for valid userId', async () => {
      // Arrange
      const mockUser = {
        _id: 'user-id',
        username: 'testuser',
        role: 'viewer'
      };
      mockRepository.findByIdWithFields.mockResolvedValue(mockUser);

      // Act
      const result = await authService.getCurrentUser('user-id');

      // Assert
      expect(result).toEqual(mockUser);
    });

    it('should throw UnauthorizedError for non-existent user', async () => {
      // Arrange
      mockRepository.findByIdWithFields.mockResolvedValue(null);

      // Act & Assert
      await expect(
        authService.getCurrentUser('non-existent')
      ).rejects.toThrow(UnauthorizedError);
    });
  });
});
