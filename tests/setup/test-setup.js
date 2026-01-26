/**
 * Setup de Testes Sem Sofrimento
 * 
 * Configuração base para testes unitários e integração
 * Mock automático de repositories
 */

import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongoServer;

/**
 * Iniciar banco de dados em memória
 */
export async function setupTestDatabase() {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  
  await mongoose.connect(mongoUri);
  console.log('🧪 Test database connected');
}

/**
 * Limpar banco de dados entre testes
 */
export async function clearTestDatabase() {
  const collections = mongoose.connection.collections;
  
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

/**
 * Fechar conexão do banco de testes
 */
export async function closeTestDatabase() {
  await mongoose.disconnect();
  await mongoServer.stop();
  console.log('🧪 Test database disconnected');
}

/**
 * Mock de Repository padrão
 */
export function createMockRepository() {
  return {
    create: jest.fn(),
    findById: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    countDocuments: jest.fn(),
    aggregate: jest.fn()
  };
}

/**
 * Mock de CacheManager
 */
export function createMockCacheManager() {
  return {
    get: jest.fn(),
    set: jest.fn(),
    has: jest.fn(),
    delete: jest.fn(),
    invalidate: jest.fn(),
    clear: jest.fn(),
    getStats: jest.fn(() => ({
      hits: 0,
      misses: 0,
      hitRate: 0
    }))
  };
}

/**
 * Mock de Request/Response
 */
export function createMockRequest(overrides = {}) {
  return {
    body: {},
    params: {},
    query: {},
    user: { id: 'test-user-id', role: 'user' },
    session: { id: 'test-session-id' },
    headers: {},
    ip: '127.0.0.1',
    get: jest.fn(),
    ...overrides
  };
}

export function createMockResponse() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis()
  };
  
  return res;
}

/**
 * Helper para testes de controllers
 */
export async function testController(controller, reqOverrides = {}) {
  const req = createMockRequest(reqOverrides);
  const res = createMockResponse();
  
  await controller(req, res);
  
  return {
    req,
    res,
    statusCode: res.status.mock.calls[0]?.[0] || 200,
    data: res.json.mock.calls[0]?.[0]
  };
}

/**
 * Helper para testes de services
 */
export function createTestService(ServiceClass, mockRepository) {
  const service = new ServiceClass();
  service.repository = mockRepository;
  return service;
}

/**
 * Dados de teste padrão
 */
export const testFixtures = {
  user: {
    id: 'test-user-id',
    name: 'Test User',
    email: 'test@example.com',
    role: 'user'
  },
  
  admin: {
    id: 'test-admin-id',
    name: 'Test Admin',
    email: 'admin@example.com',
    role: 'admin'
  },
  
  record: {
    _id: '507f1f77bcf86cd799439011',
    protocolo: 'TEST-001',
    titulo: 'Test Record',
    descricao: 'Test description',
    secretaria: 'Test Secretaria',
    status: 'Pendente',
    dataCriacaoIso: new Date().toISOString()
  },
  
  chatMessage: {
    _id: '507f1f77bcf86cd799439012',
    sessionId: 'test-session-id',
    message: 'Test message',
    response: 'Test response',
    timestamp: new Date()
  }
};

/**
 * Setup global para Jest
 */
export function setupJestGlobal() {
  // Timeout padrão para testes assíncronos
  jest.setTimeout(10000);
  
  // Mock de console.log em testes
  global.console = {
    ...console,
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };
  
  // Variáveis globais de teste
  global.testFixtures = testFixtures;
}

/**
 * Suite de testes padrão para módulos
 */
export function createModuleTestSuite(moduleName, ServiceClass, ControllerClass) {
  describe(`${moduleName} Module`, () => {
    let mockRepository;
    let service;
    let mockCacheManager;

    beforeEach(() => {
      mockRepository = createMockRepository();
      mockCacheManager = createMockCacheManager();
      service = createTestService(ServiceClass, mockRepository);
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    describe('Service', () => {
      // Testes básicos do service
      test('should be instantiated', () => {
        expect(service).toBeDefined();
        expect(service.repository).toBeDefined();
      });
    });

    describe('Controller', () => {
      // Testes básicos do controller
      test('should handle requests', async () => {
        const controller = new ControllerClass();
        expect(controller).toBeDefined();
      });
    });
  });
}

/**
 * Validar estrutura de módulo
 */
export function validateModuleStructure(modulePath) {
  const fs = require('fs');
  const path = require('path');
  
  const requiredFiles = [
    'controllers',
    'services', 
    'repositories',
    'routes'
  ];

  const missing = [];
  
  for (const file of requiredFiles) {
    const filePath = path.join(modulePath, file);
    if (!fs.existsSync(filePath)) {
      missing.push(file);
    }
  }

  return {
    valid: missing.length === 0,
    missing
  };
}
