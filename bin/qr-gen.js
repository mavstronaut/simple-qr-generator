#!/usr/bin/env node
import { run, UsageError, HELP } from "../src/index.js";

try {
  await run(process.argv.slice(2));
} catch (err) {
  if (err instanceof UsageError || err?.code?.startsWith?.("ERR_PARSE_ARGS")) {
    console.error(`Error: ${err.message}\n\n${HELP}`);
  } else {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exit(1);
}
