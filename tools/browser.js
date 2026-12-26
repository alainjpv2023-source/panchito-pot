// Playwright is for development only. Supply a system browser if needed.
module.exports = () =>
  require('playwright').chromium.launch(
    process.env.CHROME ? { executablePath: process.env.CHROME } : {},
  );
