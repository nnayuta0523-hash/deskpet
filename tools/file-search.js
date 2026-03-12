/* ============================================
   工具：文件搜索
   ============================================ */

const { exec } = require('child_process');

const definition = {
  description: '在 macOS 上搜索文件。可以按文件名搜索，返回匹配的文件路径列表（最多10个）。',
  parameters: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: '搜索关键词，例如文件名或部分文件名',
      },
      fileType: {
        type: 'string',
        description: '可选的文件类型过滤，例如 "pdf"、"doc"、"png"',
      },
    },
    required: ['query'],
  },
};

async function handler({ query, fileType }) {
  return new Promise((resolve) => {
    let cmd = `mdfind "kMDItemDisplayName == '*${query}*'"`;
    if (fileType) {
      cmd = `mdfind "kMDItemDisplayName == '*${query}*' && kMDItemContentType == '*${fileType}*'"`;
    }

    exec(cmd, { timeout: 5000 }, (error, stdout) => {
      if (error) {
        resolve({ success: false, files: [], message: `搜索失败: ${error.message}` });
        return;
      }

      const files = stdout.trim().split('\n')
        .filter(f => f.length > 0)
        .slice(0, 10)
        .map(f => {
          const parts = f.split('/');
          return { path: f, name: parts[parts.length - 1] };
        });

      resolve({
        success: true,
        count: files.length,
        files,
        message: files.length > 0 ? `找到 ${files.length} 个文件` : '没有找到匹配的文件',
      });
    });
  });
}

module.exports = { definition, handler };
