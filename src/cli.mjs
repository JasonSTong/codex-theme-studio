#!/usr/bin/env node
import { pathToFileURL } from "node:url";

import { startServer, createApplication } from "./server.mjs";

function parse(argv) {
  const [command = "start", ...flags] = argv;
  const known = new Set(["--no-open"]);
  for (const flag of flags) if (!known.has(flag)) throw new Error(`未知参数：${flag}`);
  return { command, openBrowser: !flags.includes("--no-open") };
}

export async function run(argv = process.argv.slice(2)) {
  const options = parse(argv);
  if (options.command === "start") {
    const app = await startServer({ openBrowser: options.openBrowser });
    process.stdout.write(`Codex Theme Studio 已启动\n${app.url}\n按 Control+C 停止。\n`);
    const close = async () => {
      await app.close();
      process.exit(0);
    };
    process.once("SIGINT", close);
    process.once("SIGTERM", close);
    return app;
  }
  if (options.command === "status") {
    const app = await createApplication();
    const status = await app.supervisor.status();
    app.supervisor.close();
    process.stdout.write(`${JSON.stringify(status, null, 2)}\n`);
    return status;
  }
  throw new Error(`未知命令：${options.command}`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  run().catch((error) => {
    process.stderr.write(`Codex Theme Studio：${error.message}\n`);
    process.exitCode = 1;
  });
}
