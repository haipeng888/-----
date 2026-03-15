const chatAIService = require('../services/chatAIService');

/**
 * 对话式AI控制器
 * 处理聊天相关的HTTP请求
 */
class ChatAIController {
  /**
   * 创建新对话会话
   */
  async createSession(req, res) {
    try {
      const userId = req.user?.id || null;
      const session = chatAIService.createSession(userId);
      
      res.json({
        code: 200,
        message: '会话创建成功',
        data: {
          sessionId: session.id,
          createdAt: session.createdAt
        }
      });
    } catch (error) {
      console.error('创建会话失败:', error);
      res.status(500).json({
        code: 500,
        message: '创建会话失败'
      });
    }
  }

  /**
   * 发送消息
   */
  async sendMessage(req, res) {
    try {
      const { sessionId } = req.params;
      const { message } = req.body;

      if (!sessionId) {
        return res.status(400).json({
          code: 400,
          message: '会话ID不能为空'
        });
      }

      if (!message || message.trim().length === 0) {
        return res.status(400).json({
          code: 400,
          message: '消息内容不能为空'
        });
      }

      const result = await chatAIService.sendMessage(sessionId, message.trim());
      
      res.json({
        code: 200,
        message: 'success',
        data: result
      });
    } catch (error) {
      console.error('发送消息失败:', error);
      
      if (error.message === '会话不存在或已过期') {
        return res.status(404).json({
          code: 404,
          message: '会话不存在或已过期，请重新创建会话'
        });
      }
      
      res.status(500).json({
        code: 500,
        message: error.message || '发送消息失败'
      });
    }
  }

  /**
   * 获取对话历史
   */
  async getHistory(req, res) {
    try {
      const { sessionId } = req.params;
      const session = chatAIService.getSession(sessionId);

      if (!session) {
        return res.status(404).json({
          code: 404,
          message: '会话不存在或已过期'
        });
      }

      res.json({
        code: 200,
        message: 'success',
        data: {
          sessionId: session.id,
          messages: session.messages,
          context: {
            constraints: session.context.constraints,
            state: session.context.state,
            generatedPackagesCount: session.context.generatedPackages.length
          }
        }
      });
    } catch (error) {
      console.error('获取历史失败:', error);
      res.status(500).json({
        code: 500,
        message: '获取历史失败'
      });
    }
  }

  /**
   * 清空对话
   */
  async clearSession(req, res) {
    try {
      const { sessionId } = req.params;
      const session = chatAIService.clearSession(sessionId);

      if (!session) {
        return res.status(404).json({
          code: 404,
          message: '会话不存在或已过期'
        });
      }

      res.json({
        code: 200,
        message: '会话已清空',
        data: {
          sessionId: session.id
        }
      });
    } catch (error) {
      console.error('清空会话失败:', error);
      res.status(500).json({
        code: 500,
        message: '清空会话失败'
      });
    }
  }

  /**
   * 删除会话
   */
  async deleteSession(req, res) {
    try {
      const { sessionId } = req.params;
      const deleted = chatAIService.deleteSession(sessionId);

      if (!deleted) {
        return res.status(404).json({
          code: 404,
          message: '会话不存在或已过期'
        });
      }

      res.json({
        code: 200,
        message: '会话已删除'
      });
    } catch (error) {
      console.error('删除会话失败:', error);
      res.status(500).json({
        code: 500,
        message: '删除会话失败'
      });
    }
  }

  /**
   * 获取当前生成的套餐
   */
  async getCurrentPackage(req, res) {
    try {
      const { sessionId } = req.params;
      const session = chatAIService.getSession(sessionId);

      if (!session) {
        return res.status(404).json({
          code: 404,
          message: '会话不存在或已过期'
        });
      }

      const lastPackage = session.context.generatedPackages[session.context.generatedPackages.length - 1];

      if (!lastPackage) {
        return res.status(404).json({
          code: 404,
          message: '当前会话还没有生成套餐'
        });
      }

      res.json({
        code: 200,
        message: 'success',
        data: {
          package: lastPackage,
          allPackages: session.context.generatedPackages
        }
      });
    } catch (error) {
      console.error('获取套餐失败:', error);
      res.status(500).json({
        code: 500,
        message: '获取套餐失败'
      });
    }
  }

  /**
   * 获取会话统计
   */
  async getStats(req, res) {
    try {
      const stats = chatAIService.getStats();
      
      res.json({
        code: 200,
        message: 'success',
        data: stats
      });
    } catch (error) {
      console.error('获取统计失败:', error);
      res.status(500).json({
        code: 500,
        message: '获取统计失败'
      });
    }
  }
}

module.exports = new ChatAIController();
