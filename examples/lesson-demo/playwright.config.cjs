const {defineConfig} = require('@playwright/test');
module.exports = defineConfig({
  testDir: './e2e',
  use: {baseURL:'http://127.0.0.1:3100', trace:'retain-on-failure', screenshot:'only-on-failure', video:'retain-on-failure'},
  webServer: {command:'node src/server.js', env:{PORT:'3100',HOST:'127.0.0.1'}, url:'http://127.0.0.1:3100/healthz', reuseExistingServer:false},
  reporter: [['list'], ['html', {open:'never'}]]
});
