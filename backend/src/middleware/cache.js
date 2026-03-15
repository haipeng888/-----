/**
 * 缓存中间件
 * 使用 node-cache 实现API响应缓存
 */

const NodeCache = require('node-cache');

// 创建缓存实例
const cache = new NodeCache({
  stdTTL: 300, // 默认5分钟
  checkperiod: 60, // 每分钟检查过期
  useClones: false,
  deleteOnExpire: true
});

// 缓存统计信息
const cacheStats = {
  hits: 0,
  misses: 0,
  keys: () => cache.keys().length
};

/**
 * 缓存中间件
 * @param {number} duration - 缓存时间（秒），默认300秒（5分钟）
 * @param {function} keyGenerator - 自定义缓存key生成函数
 */
const cacheMiddleware = (duration = 300, keyGenerator = null) => {
  return (req, res, next) => {
    // 生成缓存key
    const key = keyGenerator 
      ? keyGenerator(req)
      : `__cache__${req.method}__${req.originalUrl || req.url}`;
    
    // 尝试从缓存获取
    const cachedResponse = cache.get(key);
    
    if (cachedResponse) {
      cacheStats.hits++;
      console.log(`📦 [缓存命中] ${key}`);
      return res.json(cachedResponse);
    }
    
    cacheStats.misses++;
    
    // 重写 res.json 方法以缓存响应
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      // 只缓存成功的响应
      if (body && body.code === 200) {
        cache.set(key, body, duration);
        console.log(`💾 [缓存存储] ${key}, TTL: ${duration}s`);
      }
      return originalJson(body);
    };
    
    next();
  };
};

/**
 * 清除匹配的缓存
 * @param {string|RegExp} pattern - 匹配模式
 */
const clearCache = (pattern) => {
  const keys = cache.keys();
  let deletedCount = 0;
  
  keys.forEach(key => {
    if (typeof pattern === 'string') {
      if (key.includes(pattern)) {
        cache.del(key);
        deletedCount++;
      }
    } else if (pattern instanceof RegExp) {
      if (pattern.test(key)) {
        cache.del(key);
        deletedCount++;
      }
    }
  });
  
  if (deletedCount > 0) {
    console.log(`🗑️ [缓存清除] 模式: ${pattern}, 清除 ${deletedCount} 条缓存`);
  }
  
  return deletedCount;
};

/**
 * 获取缓存统计
 */
const getCacheStats = () => {
  return {
    ...cacheStats,
    keys: cache.keys().length,
    hitRate: cacheStats.hits + cacheStats.misses > 0 
      ? ((cacheStats.hits / (cacheStats.hits + cacheStats.misses)) * 100).toFixed(2) + '%'
      : '0%'
  };
};

/**
 * 清除所有缓存
 */
const clearAllCache = () => {
  const count = cache.keys().length;
  cache.flushAll();
  cacheStats.hits = 0;
  cacheStats.misses = 0;
  console.log(`🗑️ [缓存清空] 共清除 ${count} 条缓存`);
  return count;
};

module.exports = {
  cache,
  cacheMiddleware,
  clearCache,
  getCacheStats,
  clearAllCache
};
