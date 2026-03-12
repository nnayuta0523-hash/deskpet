/* ============================================
   工具：备忘录
   ============================================ */

const fs = require('fs');
const path = require('path');

const NOTES_FILE = path.join(__dirname, '..', 'notes.json');

const definition = {
  description: '管理本地备忘录/笔记。可以添加新笔记、查看所有笔记、删除笔记。',
  parameters: {
    type: 'object',
    properties: {
      action: {
        type: 'string',
        enum: ['add', 'list', 'delete', 'search'],
        description: '操作类型：add 添加笔记，list 列出所有笔记，delete 删除笔记，search 搜索笔记',
      },
      content: {
        type: 'string',
        description: '笔记内容（add 时必需）',
      },
      id: {
        type: 'number',
        description: '笔记 ID（delete 时必需）',
      },
      query: {
        type: 'string',
        description: '搜索关键词（search 时使用）',
      },
    },
    required: ['action'],
  },
};

function loadNotes() {
  try {
    if (fs.existsSync(NOTES_FILE)) {
      return JSON.parse(fs.readFileSync(NOTES_FILE, 'utf-8'));
    }
  } catch (e) {}
  return [];
}

function saveNotes(notes) {
  fs.writeFileSync(NOTES_FILE, JSON.stringify(notes, null, 2));
}

async function handler({ action, content, id, query }) {
  const notes = loadNotes();

  switch (action) {
    case 'add': {
      if (!content) return { success: false, message: '请提供笔记内容' };
      const note = {
        id: Date.now(),
        content,
        createdAt: new Date().toLocaleString('zh-CN'),
      };
      notes.push(note);
      saveNotes(notes);
      return { success: true, note, total: notes.length, message: `已添加笔记 ✅` };
    }

    case 'list': {
      const recent = notes.slice(-10).reverse();
      return {
        success: true,
        total: notes.length,
        notes: recent,
        message: notes.length > 0 ? `共有 ${notes.length} 条笔记` : '还没有笔记',
      };
    }

    case 'delete': {
      if (!id) return { success: false, message: '请提供要删除的笔记 ID' };
      const idx = notes.findIndex(n => n.id === id);
      if (idx === -1) return { success: false, message: '未找到该笔记' };
      notes.splice(idx, 1);
      saveNotes(notes);
      return { success: true, message: '已删除笔记 ✅' };
    }

    case 'search': {
      if (!query) return { success: false, message: '请提供搜索关键词' };
      const results = notes.filter(n => n.content.includes(query));
      return {
        success: true,
        count: results.length,
        notes: results.slice(-5),
        message: results.length > 0 ? `找到 ${results.length} 条相关笔记` : '没有找到相关笔记',
      };
    }

    default:
      return { success: false, message: '不支持的操作' };
  }
}

module.exports = { definition, handler };
