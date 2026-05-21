import "dotenv/config";
import { runWalletCheck } from "./helpers/checkMatches.js";
import { getAddrFromRandomPk } from "./helpers/pk.js";
import {
  appendRecord,
  flushRemaining,
  initSave,
  resetSave,
} from "./helpers/save.js";

const FILES_BEFORE_CHECK = Number(process.env.FILES_BEFORE_CHECK ?? 10_000);

async function loopOncePk() {
  const { privateKey, addresses } = await getAddrFromRandomPk();
  return appendRecord({ privateKey, addresses });
}

async function onBatchComplete() {
  await flushRemaining();
  console.log(`\n${FILES_BEFORE_CHECK} files saved — running wallet check ...\n`);
  await runWalletCheck();
  resetSave(1);
  console.log(`\nresuming private-key scan from file index 1\n`);
}

async function main() {
  initSave(1);
  console.log(
    `run.js started (same as "node index.js -m 1", check every ${FILES_BEFORE_CHECK} files)`,
  );

  while (true) {
    try {
      const savedIndex = await loopOncePk();
      if (savedIndex === FILES_BEFORE_CHECK) {
        await onBatchComplete();
      }
    } catch (err) {
      console.error("loop error:", err.message);
    }
  }
}

main().catch((err) => {
  console.error("run.js failed:", err.message);
  process.exit(1);
});
