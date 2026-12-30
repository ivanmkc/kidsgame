// Inspect every English rehearsal on an exported build using a touch viewport.
const { chromium } = require("playwright-core"),
  { spawn } = require("node:child_process"),
  { once } = require("node:events"),
  fs = require("node:fs"),
  examples = require("../src/curriculum/examples.json");
const dir = process.argv[2];
const base = process.env.KGB_BASE;
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    ignoreDefaultArgs: ["--mute-audio"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const id = (s) => p.getByTestId(s).first();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400 && /voice|guides/.test(r.url()))
        errors.push(r.url());
    });
    await p.goto(base, { waitUntil: "domcontentloaded", timeout: 60000 });
    await id("menu-spotit").waitFor({ timeout: 60000 });
    for (const [key, item] of Object.entries(examples)) {
      let recording;
      try {
        if (key === "carmode") await p.goto(base + "#/carmode");
        if (process.env.PULSE_SINK) {
          const fd = fs.openSync(dir + "/" + key + ".raw", "w");
          recording = spawn(
            "parec",
            [
              "-d",
              process.env.PULSE_SINK + ".monitor",
              "--rate=24000",
              "--channels=1",
              "--raw",
              "--latency-msec=40",
            ],
            { stdio: ["ignore", fd, "inherit"] },
          );
          fs.closeSync(fd);
        }
        await id("example-" + key).tap({ timeout: 14000 });
        await id("example-panel").waitFor({ timeout: 5000 });
        const wrong = id("example-pick-" + (1 - item.answer)),
          right = id("example-pick-" + item.answer);
        const dims = await right.boundingBox();
        if (
          !dims ||
          dims.width < 48 ||
          dims.height < 48 ||
          dims.y + dims.height > 568
        )
          throw Error("layout " + JSON.stringify(dims));
        if (recording) {
          const withNotes = [
            "highlow",
            "bells",
            "steadybeat",
            "samediff",
            "fastslow",
            "echobeat",
          ].includes(key);
          await p.waitForTimeout(withNotes ? 9400 : 4600);
        }
        await wrong.tap();
        await p
          .getByText("Try the one with the hand.")
          .first()
          .waitFor({ timeout: 4500 });
        await p.screenshot({ path: dir + "/" + key + ".jpg", quality: 83 });
        await right.tap();
        await p.getByText("You found it!").first().waitFor({ timeout: 4500 });
        await id("example-close").tap();
        await id("example-panel").waitFor({ state: "hidden" });
        console.log(key, "complete");
      } catch (error) {
        errors.push(key + " " + error.message.slice(0, 130));
        console.log(errors.at(-1));
        if (await id("example-close").count()) await id("example-close").tap();
      } finally {
        if (recording && recording.exitCode === null) {
          const stopped = once(recording, "close");
          recording.kill();
          await stopped;
        }
      }
    }
    fs.writeFileSync(dir + "/errors.json", JSON.stringify(errors));
    if (errors.length) process.exitCode = 1;
  } finally {
    await b.close();
  }
})();
