/**
 * CacheManager Unificado
 * 
 * Substitui 14 sistemas de cache diferentes
 * Estratégia: Memória → Disco → Banco
 */

import NodeCache from 'node-cache';
import fs from 'fs/promises';
import path from 'path';
import { logger } from '../../utils/logger.js';

export class CacheManager {
  constructor() {
    this.memoryCache = new NodeCache({ 
      stdTTL: 600, // 10 minutos padrão
      checkperiod: 120 // Verificar itens expirados a cada 2 minutos
    });
    
    this.diskCacheDir = path.join(process.cwd(), '.cache');
    this.ensureCacheDir();
    
    this.strategies = {
      memory: this.memoryCache.bind(this.memoryCache),
      disk: this.diskCache.bind(this),
      database: this.databaseCache.bind(this)
    };

    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      errors: 0
    };
  }

  /**
   * Garantir que diretório de cache existe
   */
  async ensureCacheDir() {
    try {
      await fs.mkdir(this.diskCacheDir, { recursive: true });
    } catch (error) {
      logger.warn('Erro ao criar diretório de cache:', error.message);
    }
  }

  /**
   * Obter valor do cache (estratégia auto)
   */
  async get(key, strategy = 'auto') {
    try {
      // Estratégia auto: tenta memória → disco → banco
      if (strategy === 'auto') {
        // 1. Tentar memória (mais rápido)
        let value = this.memoryCache.get(key);
        if (value !== undefined) {
          this.stats.hits++;
          return value;
        }

        // 2. Tentar disco
        value = await this.diskCache(key);
        if (value !== undefined) {
          // Promover para memória
          this.memoryCache.set(key, value);
          this.stats.hits++;
          return value;
        }

        // 3. Tentar banco
        value = await this.databaseCache(key);
        if (value !== undefined) {
          // Promover para memória e disco
          this.memoryCache.set(key, value);
          await this.diskCache(key, value);
          this.stats.hits++;
          return value;
        }

        this.stats.misses++;
        return undefined;
      }

      // Estratégia específica
      const value = await this.strategies[strategy](key);
      if (value !== undefined) {
        this.stats.hits++;
      } else {
        this.stats.misses++;
      }
      return value;
    } catch (error) {
      this.stats.errors++;
      logger.warn(`Cache get error for key ${key}:`, error.message);
      return undefined;
    }
  }

  /**
   * Definir valor no cache
   */
  async set(key, value, ttl = 600, strategy = 'auto') {
    try {
      if (strategy === 'auto') {
        // Salvar em todos os níveis
        this.memoryCache.set(key, value, ttl);
        await this.diskCache(key, value, ttl);
        await this.databaseCache(key, value, ttl);
        this.stats.sets++;
        return true;
      }

      await this.strategies[strategy](key, value, ttl);
      this.stats.sets++;
      return true;
    } catch (error) {
      this.stats.errors++;
      logger.warn(`Cache set error for key ${key}:`, error.message);
      return false;
    }
  }

  /**
   * Verificar se chave existe
   */
  async has(key) {
    const value = await this.get(key);
    return value !== undefined;
  }

  /**
   * Deletar chave específica
   */
  async delete(key) {
    try {
      this.memoryCache.del(key);
      await this.diskCacheDelete(key);
      await this.databaseCacheDelete(key);
      this.stats.deletes++;
      return true;
    } catch (error) {
      this.stats.errors++;
      logger.warn(`Cache delete error for key ${key}:`, error.message);
      return false;
    }
  }

  /**
   * Invalidar chaves por padrão
   */
  async invalidate(pattern) {
    try {
      let deletedCount = 0;

      // Invalidar em memória
      const memoryKeys = this.memoryCache.keys();
      const matchingMemoryKeys = memoryKeys.filter(key => key.includes(pattern));
      this.memoryCache.del(matchingMemoryKeys);
      deletedCount += matchingMemoryKeys.length;

      // Invalidar em disco
      const diskDeleted = await this.invalidateDisk(pattern);
      deletedCount += diskDeleted;

      // Invalidar no banco
      const dbDeleted = await this.invalidateDatabase(pattern);
      deletedCount += dbDeleted;

      this.stats.deletes += deletedCount;
      return deletedCount;
    } catch (error) {
      this.stats.errors++;
      logger.warn(`Cache invalidate error for pattern ${pattern}:`, error.message);
      return 0;
    }
  }

  /**
   * Limpar todo o cache
   */
  async clear() {
    try {
      this.memoryCache.flushAll();
      await this.clearDisk();
      await this.clearDatabase();
      this.stats.deletes++;
      logger.info('Cache limpo completamente');
      return true;
    } catch (error) {
      this.stats.errors++;
      logger.warn('Cache clear error:', error.message);
      return false;
    }
  }

  /**
   * Cache em disco
   */
  async diskCache(key, value, ttl) {
    const cacheFile = path.join(this.diskCacheDir, `${key}.json`);
    
    if (value !== undefined) {
      // Salvar valor
      const data = {
        value,
        expires: Date.now() + (ttl * 1000),
        timestamp: Date.now()
      };
      
      await fs.writeFile(cacheFile, JSON.stringify(data, null, 2));
      return value;
    }

    // Obter valor
    try {
      const data = await fs.readFile(cacheFile, 'utf8');
      const parsed = JSON.parse(data);
      
      if (parsed.expires > Date.now()) {
        return parsed.value;
      }
      
      // Expirado, deletar
      await fs.unlink(cacheFile);
      return undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Deletar do disco
   */
  async diskCacheDelete(key) {
    const cacheFile = path.join(this.diskCacheDir, `${key}.json`);
    try {
      await fs.unlink(cacheFile);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Invalidar no disco
   */
  async invalidateDisk(pattern) {
    try {
      const files = await fs.readdir(this.diskCacheDir);
      let deletedCount = 0;

      for (const file of files) {
        if (file.includes(pattern)) {
          await fs.unlink(path.join(this.diskCacheDir, file));
          deletedCount++;
        }
      }

      return deletedCount;
    } catch {
      return 0;
    }
  }

  /**
   * Limpar disco
   */
  async clearDisk() {
    try {
      const files = await fs.readdir(this.diskCacheDir);
      
      for (const file of files) {
        await fs.unlink(path.join(this.diskCacheDir, file));
      }

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Cache no banco de dados
   */
  async databaseCache(key, value, ttl) {
    // TODO: Implementar com AggregationCache model quando disponível
    // Por enquanto, usar apenas memória e disco
    return undefined;
  }

  /**
   * Deletar do banco
   */
  async databaseCacheDelete(key) {
    // TODO: Implementar
    return 0;
  }

  /**
   * Invalidar no banco
   */
  async invalidateDatabase(pattern) {
    // TODO: Implementar
    return 0;
  }

  /**
   * Limpar banco
   */
  async clearDatabase() {
    // TODO: Implementar
    return true;
  }

  /**
   * Obter estatísticas do cache
   */
  getStats() {
    const memoryStats = this.memoryCache.getStats();
    
    return {
      ...this.stats,
      memory: {
        keys: memoryStats.keys,
        hits: memoryStats.hits,
        misses: memoryStats.misses,
        ksize: memoryStats.ksize,
        vsize: memoryStats.vsize
      },
      hitRate: this.stats.hits / (this.stats.hits + this.stats.misses) * 100 || 0
    };
  }

  /**
   * Limpar arquivos expirados do disco
   */
  async cleanupExpired() {
    try {
      const files = await fs.readdir(this.diskCacheDir);
      let cleanedCount = 0;

      for (const file of files) {
        const filePath = path.join(this.diskCacheDir, file);
        
        try {
          const data = await fs.readFile(filePath, 'utf8');
          const parsed = JSON.parse(data);
          
          if (parsed.expires <= Date.now()) {
            await fs.unlink(filePath);
            cleanedCount++;
          }
        } catch {
          // Arquivo corrompido, deletar
          await fs.unlink(filePath);
          cleanedCount++;
        }
      }

      if (cleanedCount > 0) {
        logger.info(`Limpos ${cleanedCount} arquivos de cache expirados`);
      }

      return cleanedCount;
    } catch (error) {
      logger.warn('Erro ao limpar cache expirado:', error.message);
      return 0;
    }
  }

  /**
   * Iniciar limpeza automática
   */
  startAutoCleanup(intervalMinutes = 30) {
    setInterval(async () => {
      await this.cleanupExpired();
    }, intervalMinutes * 60 * 1000);

    logger.info(`Limpeza automática de cache iniciada (intervalo: ${intervalMinutes} minutos)`);
  }
}

// Singleton global
export const cacheManager = new CacheManager();

// Iniciar limpeza automática
cacheManager.startAutoCleanup();
