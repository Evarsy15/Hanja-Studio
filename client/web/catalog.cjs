const { execFileSync } = require("node:child_process");
const python =
  process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
execFileSync(python, ["../../data/build.py"], {
  cwd: __dirname,
  stdio: "inherit",
});
module.exports = require("../../data/generated/cards.json");
