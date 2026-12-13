const {defineConfig} = require("@playwright/test");

module.exports = defineConfig({
    testDir: "./e2e",
    workers: 1,
    timeout: 40000,
    use: {
        baseURL: "http://127.0.0.1:4190",
        viewport: {width: 1440, height: 1024},
        launchOptions: {executablePath: process.env.CHROMIUM_PATH || undefined}
    },
    webServer: {
        command: "node Backend/demo.js --test",
        url: "http://127.0.0.1:4190",
        timeout: 120000,
        reuseExistingServer: false
    }
});
