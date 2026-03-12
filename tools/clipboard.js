/* ============================================
   工具：剪贴板
   ============================================ */

const { clipboard } = require('electron');

const definition = {
  description: '读取或写入系统剪贴板。可以获取当前剪贴板内容，或将指定文本写入剪贴板。',
  parameters: {
    type: 'object',
    properties: {
      action: {
        type: 'string',
        enum: ['read', 'write'],
        description: '操作类型：read 读取剪贴板，write 写入到剪贴板',
      },
      text: {
        type: 'string',
        description: '当 action 为 write 时，要写入剪贴板的文本',
      },
    },
    required: ['action'],
  },
};

async function handler({ action, text }) {
  if (action === 'read') {
    const content = clipboard.readText();
    return {
      success: true,
      content: content.substring(0, 500), // 最多返回500字
      length: content.length,
      message: content ? `剪贴板内容（${content.length}字）` : '剪贴板为空',
    };
  } else if (action === 'write') {
    if (!text) return { success: false, message: '没有指定要写入的文本' };
    clipboard.writeText(text);
    return { success: true, message: '已写入剪贴板' };
  }
  return { success: false, message: '不支持的操作' };
}

module.exports = { definition, handler };
