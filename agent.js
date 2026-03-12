/* ============================================
   Agent 核心 - LLM 调用 + 工具分发
   ============================================ */

const { ipcRenderer } = require('electron');

class Agent {
  constructor() {
    // 配置
    this.config = {
      provider: 'openai', // 'openai' | 'ollama'
      openai: {
        apiKey: '',
        baseUrl: 'https://api.openai.com/v1',
        model: 'gpt-4o-mini',
      },
      ollama: {
        baseUrl: 'http://localhost:11434',
        model: 'llama3',
      },
    };

    // 对话历史
    this.conversationHistory = [];
    this.maxHistory = 20;

    // 系统提示
    this.systemPrompt = `你是一只可爱的桌面小狗助手🐶，名叫"旺旺"。
你性格活泼、热情、乐于助人。
你可以帮主人完成各种任务，包括打开应用、搜索文件、记备忘录、查系统信息等。
回答时要简洁可爱，适当使用 emoji。
如果需要执行操作，请调用对应的工具函数。
请用中文回答。`;

    // 工具注册表
    this.tools = {};
    this.toolDefinitions = [];

    // 回调
    this.onResponse = null;   // (text) => void
    this.onThinking = null;   // () => void
    this.onToolCall = null;   // (toolName, args) => void
    this.onError = null;      // (error) => void
  }

  // ---- 配置管理 ----

  loadConfig() {
    try {
      const fs = require('fs');
      const path = require('path');
      const configPath = path.join(__dirname, 'agent-config.json');
      if (fs.existsSync(configPath)) {
        const data = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        Object.assign(this.config, data);
      }
    } catch (e) {
      console.log('No config file found, using defaults');
    }
  }

  saveConfig() {
    try {
      const fs = require('fs');
      const path = require('path');
      const configPath = path.join(__dirname, 'agent-config.json');
      fs.writeFileSync(configPath, JSON.stringify(this.config, null, 2));
    } catch (e) {
      console.error('Failed to save config:', e);
    }
  }

  // ---- 工具注册 ----

  registerTool(name, definition, handler) {
    this.tools[name] = handler;
    this.toolDefinitions.push({
      type: 'function',
      function: {
        name,
        description: definition.description,
        parameters: definition.parameters,
      },
    });
  }

  // ---- 消息发送 ----

  async chat(userMessage) {
    // 添加用户消息到历史
    this.conversationHistory.push({
      role: 'user',
      content: userMessage,
    });

    // 裁剪历史
    if (this.conversationHistory.length > this.maxHistory) {
      this.conversationHistory = this.conversationHistory.slice(-this.maxHistory);
    }

    if (this.onThinking) this.onThinking();

    try {
      const response = await this.callLLM();
      return response;
    } catch (error) {
      const errMsg = `😿 出错了: ${error.message}`;
      if (this.onError) this.onError(errMsg);
      return errMsg;
    }
  }

  async callLLM() {
    if (this.config.provider === 'ollama') {
      return await this.callOllama();
    } else {
      return await this.callOpenAI();
    }
  }

  // ---- OpenAI 兼容 API ----

  async callOpenAI() {
    const { apiKey, baseUrl, model } = this.config.openai;

    if (!apiKey) {
      return '🔑 还没有设置 API Key 呢！请在设置中配置 OpenAI API Key~';
    }

    const messages = [
      { role: 'system', content: this.systemPrompt },
      ...this.conversationHistory,
    ];

    const body = {
      model,
      messages,
      temperature: 0.7,
      max_tokens: 1024,
    };

    // 如果有工具，添加工具定义
    if (this.toolDefinitions.length > 0) {
      body.tools = this.toolDefinitions;
      body.tool_choice = 'auto';
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`API 错误 (${response.status}): ${errText.substring(0, 200)}`);
    }

    const data = await response.json();
    const choice = data.choices[0];

    // 处理工具调用
    if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
      return await this.handleToolCalls(choice.message);
    }

    // 普通回复
    const text = choice.message.content;
    this.conversationHistory.push({ role: 'assistant', content: text });

    if (this.onResponse) this.onResponse(text);
    return text;
  }

  // ---- Ollama API ----

  async callOllama() {
    const { baseUrl, model } = this.config.ollama;

    const messages = [
      { role: 'system', content: this.systemPrompt + '\n\n你有以下工具可以使用，需要调用时请输出如下格式：\n[TOOL_CALL: tool_name({"param": "value"})]\n\n可用工具：\n' + this.toolDefinitions.map(t => `- ${t.function.name}: ${t.function.description}`).join('\n') },
      ...this.conversationHistory,
    ];

    try {
      const response = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages,
          stream: false,
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama 连接失败 (${response.status})`);
      }

      const data = await response.json();
      let text = data.message?.content || '汪？没听懂...';

      // 解析 Ollama 的工具调用格式
      const toolCallMatch = text.match(/\[TOOL_CALL:\s*(\w+)\((\{.*?\})\)\]/s);
      if (toolCallMatch) {
        const toolName = toolCallMatch[1];
        const toolArgs = JSON.parse(toolCallMatch[2]);
        const toolResult = await this.executeTool(toolName, toolArgs);

        // 把工具结果加入对话并再次调用
        this.conversationHistory.push({ role: 'assistant', content: text });
        this.conversationHistory.push({
          role: 'user',
          content: `[工具执行结果] ${toolName}: ${JSON.stringify(toolResult)}\n请根据这个结果回复用户。`,
        });

        return await this.callOllama();
      }

      this.conversationHistory.push({ role: 'assistant', content: text });
      if (this.onResponse) this.onResponse(text);
      return text;
    } catch (error) {
      if (error.message.includes('fetch')) {
        throw new Error('Ollama 未运行，请先启动 Ollama 服务');
      }
      throw error;
    }
  }

  // ---- 工具调用处理 (OpenAI) ----

  async handleToolCalls(assistantMessage) {
    // 将 assistant 消息加入历史
    this.conversationHistory.push(assistantMessage);

    // 执行每个工具调用
    for (const toolCall of assistantMessage.tool_calls) {
      const name = toolCall.function.name;
      const args = JSON.parse(toolCall.function.arguments);

      if (this.onToolCall) this.onToolCall(name, args);

      const result = await this.executeTool(name, args);

      // 将工具结果加入历史
      this.conversationHistory.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(result),
      });
    }

    // 用工具结果再次调用 LLM 生成最终回复
    return await this.callOpenAI();
  }

  async executeTool(name, args) {
    const handler = this.tools[name];
    if (!handler) {
      return { error: `未知工具: ${name}` };
    }

    try {
      const result = await handler(args);
      return result;
    } catch (error) {
      return { error: error.message };
    }
  }

  // ---- 清空对话 ----

  clearHistory() {
    this.conversationHistory = [];
  }
}

if (typeof module !== 'undefined') {
  module.exports = Agent;
}
