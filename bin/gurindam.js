#!/usr/bin/env node
const origEmitWarning = process.emitWarning.bind(process);
process.emitWarning = (warning, ...args) => {
  const msg = typeof warning === "string" ? warning : warning?.message ?? "";
  if (msg.includes("SQLite is an experimental feature")) {
    return;
  }
  return origEmitWarning(warning, ...args);
};

await import("../dist/src/cli/main.js");
