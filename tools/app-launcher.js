/* ============================================
   工具：打开应用
   ============================================ */

const { exec } = require('child_process');

const definition = {
  description: '在 macOS 上打开一个应用程序。可以通过应用名称来打开。',
  parameters: {
    type: 'object',
    properties: {
      appName: {
        type: 'string',
        description: '要打开的应用名称，例如 "Safari"、"Chrome"、"Visual Studio Code"、"微信"、"Finder"',
      },
    },
    required: ['appName'],
  },
};

async function handler({ appName }) {
  return new Promise((resolve) => {
    exec(`open -a "${appName}"`, (error) => {
      if (error) {
        resolve({ success: false, message: `无法打开 "${appName}": ${error.message}` });
      } else {
        resolve({ success: true, message: `已打开 ${appName}` });
      }
    });
  });
}

module.exports = { definition, handler };
