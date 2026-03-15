const NodeCache = require('node-cache');

/**
 * 请求限流缓存
 * 使用内存缓存记录每个IP的请求次数
 */
const requestCache = new NodeCache({ stdTTL: 60 }); // 1分钟窗口

/**
 * AI API调用限流中间件
 * 限制：每分钟最多10次调用
 * 
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 * @param {Function} next - Express下一个中间件
 */
const aiRateLimiter = (req, res, next) => {
  // 获取客户端标识（优先使用IP）
  const clientId = req.ip || req.connection.remoteAddress || 'unknown';
  const key = `ai_req_${clientId}`;
  
  // 获取当前请求次数
  const current = requestCache.get(key) || 0;
  
  // 检查是否超过限制
  if (current >= 10) {
    console.warn(`IP ${clientId} 触发AI接口限流`);
    return res.status(429).json({
      code: 429,
      message: '请求过于频繁，请稍后再试',
      data: {
        retryAfter: 60 // 建议60秒后重试
      }
    });
  }
  
  // 增加请求计数
  requestCache.set(key, current + 1);
  
  // 记录请求日志
  console.log(`AI接口请求: IP=${clientId}, 次数=${current + 1}/10`);
  
  next();
};

/**
 * 通用API限流中间件（可选）
 * 限制：每分钟最多100次调用
 * 
 * @param {number} maxRequests - 最大请求次数，默认100
 * @param {number} windowSeconds - 时间窗口（秒），默认60
 */
const createRateLimiter = (maxRequests = 100, windowSeconds = 60) => {
  const cache = new NodeCache({ stdTTL: windowSeconds });
  
  return (req, res, next) => {
    const clientId = req.ip || req.connection.remoteAddress || 'unknown';
    const key = `rate_${clientId}`;
    
    const current = cache.get(key) || 0;
    
    if (current >= maxRequests) {
      return res.status(429).json({
        code: 429,
        message: '请求过于频繁，请稍后再试'
      });
    }
    
    cache.set(key, current + 1);
    next();
  };
};

/**
 * 获取限流统计信息（用于监控）
 * @returns {Object} 统计信息
 */
const getRateLimitStats = () => {
  const keys = requestCache.keys();
  const stats = {
    totalTracked: keys.length,
    activeWindows: 0,
    requestsInWindow: 0
  };
  
  keys.forEach(key => {
    const count = requestCache.get(key);
    if (count > 0) {
      stats.activeWindows++;
      stats.requestsInWindow += count;
    }
  });
  
  return stats;
};

module.exports = {
  aiRateLimiter,
  createRateLimiter,
  getRateLimitStats
};
