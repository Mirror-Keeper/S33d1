const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(
  path.join(__dirname, "reflection-engine.js"),
  "utf8"
);
const browserContext = { window: {} };
vm.runInNewContext(source, browserContext, {
  filename: "reflection-engine.js"
});

const analyseCrossFragmentConnections =
  browserContext.window.analyseCrossFragmentConnections;
const findConnectionContexts = browserContext.window.findConnectionContexts;
const normalize = value => JSON.parse(JSON.stringify(value));

const tests = [
  [
    "word contexts preserve exact source slices and order",
    () => {
      const body = " \tBeacon, near the shore!\r\nThe BEACON rests.\nBeacon?";

      assert.deepEqual(
        normalize(findConnectionContexts(body, "word", "beacon")),
        [
          " \tBeacon, near the shore!",
          "\r\nThe BEACON rests.",
          "\nBeacon?"
        ]
      );
    }
  ],
  [
    "repeated matches in a sentence return that passage once",
    () => {
      const body = "Beacon, beacon echoes.\nAgain, beacon!";

      assert.deepEqual(
        normalize(findConnectionContexts(body, "word", "beacon")),
        ["Beacon, beacon echoes.", "\nAgain, beacon!"]
      );
    }
  ],
  [
    "phrase contexts use normalized tokens but preserve original text",
    () => {
      const body = "  Quiet,\tRiver bends? \nquiet river, then quiet\tRIVER!";

      assert.deepEqual(
        normalize(findConnectionContexts(body, "phrase", "quiet river")),
        [
          "  Quiet,\tRiver bends?",
          " \nquiet river, then quiet\tRIVER!"
        ]
      );
    }
  ],
  [
    "phrases never match across sentence boundaries",
    () => {
      const body = "quiet. river flows! quiet? river rests.";

      assert.deepEqual(
        normalize(findConnectionContexts(body, "phrase", "quiet river")),
        []
      );
    }
  ],
  [
    "word matching uses whole tokens",
    () => {
      assert.deepEqual(
        normalize(findConnectionContexts("starfish. a star, stars.", "word", "star")),
        [" a star, stars."]
      );
    }
  ],
  [
    "fragment references resolve to original snapshot positions",
    () => {
      const result = analyseCrossFragmentConnections([
        { id: "same", body: "shared beacon" },
        { id: "same", body: "shared beacon" },
        null,
        { id: "other", body: "shared beacon" }
      ]);

      assert.deepEqual(
        normalize(
          result.sharedWords.find(({ value }) => value === "beacon").fragmentRefs
        ),
        ["Loaded fragment 1", "Loaded fragment 4"]
      );
      assert.deepEqual(normalize(result.fragmentIndexesByReference), {
        "Loaded fragment 1": 0,
        "Loaded fragment 4": 3
      });
    }
  ],
  [
    "invalid context requests fail explicitly",
    () => {
      assert.throws(
        () => findConnectionContexts("<p>beacon</p>", "unknown", "beacon"),
        error => error.name === "TypeError"
      );
      assert.throws(
        () => findConnectionContexts("beacon", "phrase", "beacon"),
        error => error.name === "TypeError"
      );
    }
  ]
];

let failures = 0;
for (const [name, run] of tests) {
  try {
    run();
    console.log(`PASS ${name}`);
  } catch (error) {
    failures++;
    console.error(`FAIL ${name}`);
    console.error(error.stack || error);
  }
}

console.log(`\n${tests.length - failures}/${tests.length} tests passed`);
if (failures > 0) process.exitCode = 1;
