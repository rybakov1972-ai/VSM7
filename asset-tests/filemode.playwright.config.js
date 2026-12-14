const { defineConfig, devices } = require('@playwright/test');
const path = require('path');
const os = require('os');
// Starts a fresh file-backed VSM server (scripts/vsm7_file_server.py) on :4174 with an empty temp workspace
// and runs the SCT flow spec against it. Added by VSM10 beta; no engine code is touched.
const PORT = 4174;
const workspaceDir = path.join(os.tmpdir(), 'vsm10-filemode-workspaces-' + Date.now());
module.exports = defineConfig({
  testDir: __dirname,
  testMatch: 'workshop-sct-flow.filemode.js',
  timeout: 90000,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:' + PORT, ...devices['Desktop Chrome'], viewport: { width: 1440, height: 820 } },
  webServer: {
    command: 'python3 scripts/vsm7_file_server.py --host 127.0.0.1 --port ' + PORT + ' --workspace-dir "' + workspaceDir + '"',
    cwd: path.join(__dirname, '..'),
    url: 'http://127.0.0.1:' + PORT + '/api/storage/health',
    reuseExistingServer: false
  }
});
