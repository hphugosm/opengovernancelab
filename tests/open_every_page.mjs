#!/usr/bin/env node
// Opens every page the portal itself links to by a fixed address, at 375 px, and says which ones fail. About a minute for 60 pages.
//
//   node tests/open_every_page.mjs ADDRESS          exit 0 when all opened, 1 when one failed
//   node tests/open_every_page.mjs --list           only the addresses, read from site/portal/src
//
// ADDRESS is where the portal is served: an export on this machine before a merge, or the live site after a publish. New data can break a
// page nobody changed (docs/adr/0004-data-and-pages-in-two-parts.md). A page fails when its code throws, when it shows the portal's own
// "Det gikk ikke" or "Vi fikk ikke hentet siden", or when nothing is shown within 30 seconds. Requests that are not a plain read, or go to another host, are stopped.
import { createRequire } from "node:module";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../site/portal/src/", import.meta.url));
const code = readdirSync(source).filter(name => name.endsWith(".js")).map(name => readFileSync(source + name, "utf8")).join("\n");
const pages = ["", ...new Set([...code.matchAll(/\blink\("([a-z0-9/_-]*[a-z0-9])"[,)]/g)].map(m => m[1]))].sort();
if (process.argv[2] === "--list") { console.log(pages.join("\n")); process.exit(0); }
if (!/^https?:\/\//.test(process.argv[2] || "")) { console.error("node tests/open_every_page.mjs ADDRESS | --list"); process.exit(2); }

const base = new URL(process.argv[2]), { chromium } = createRequire(import.meta.url)("playwright"), browser = await chromium.launch(), waiting = [...pages];
let failed = 0;

async function open(hash) {
  const page = await browser.newPage({ viewport: { width: 375, height: 800 }, locale: "nb-NO" }), faults = [];
  await page.route("**/*", route => new URL(route.request().url()).host === base.host && ["GET", "HEAD"].includes(route.request().method()) ? route.continue() : route.abort());
  page.on("pageerror", error => faults.push("error in the page's code: " + error.message));
  try {
    await page.goto(base.href + "#" + hash);
    await page.waitForFunction(() => { const v = document.getElementById("view"), o = document.getElementById("xp"); return (o && o.innerText.length > 50) || (v && v.childElementCount && !/^\s*Henter …/.test(v.innerText)); }, null, { timeout: 30000 });
    await page.waitForTimeout(1500);  // the parts that come after the first text
    const said = await page.evaluate(() => (/(Det gikk ikke|Vi fikk ikke hentet siden)[^]{0,160}/.exec(document.body.innerText) || [""])[0]);
    if (said) faults.push("the page says: " + said.replace(/\s+/g, " "));
  } catch (error) { faults.push(String(error.message).split("\n")[0]); }
  await page.close();
  if (faults.length) { failed++; console.log("#" + hash + "\n  " + faults.slice(0, 3).join("\n  ")); }
}

await Promise.all([1, 2, 3].map(async () => { while (waiting.length) await open(waiting.shift()); }));
await browser.close();
console.log(`${pages.length} pages opened, ${failed} failed`);
process.exit(failed ? 1 : 0);
