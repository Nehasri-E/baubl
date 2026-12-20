import { test } from "node:test";
import assert from "node:assert/strict";
import { readPortfolio, portfolioUpdate } from "../src/lib/vendor-portfolio.ts";

const sample = [
  { id: "a", caption: "Warm", art: { seed: 12, palette: ["#fff"] } },
  { id: "b", caption: "Home", storagePath: "portfolio/test/photo.jpg" },
];

test("new vendor can edit a blank portfolio including a JSON-wrapped empty list", () => {
  for (const raw of [null, undefined, [], "[]", JSON.stringify("[]")]) {
    assert.deepEqual(readPortfolio(raw), { portfolio: [] });
  }
});

test("seed illustrations and uploaded photos survive raw, JSON and nested JSON reads", () => {
  const encoded = JSON.stringify(sample);
  for (const raw of [sample, encoded, JSON.stringify(encoded)]) {
    const result = readPortfolio(raw);
    assert.deepEqual(result, { portfolio: sample });
    assert.deepEqual(portfolioUpdate(result), { portfolio: encoded });
  }
});

test("one unreadable portfolio does not hide other vendors or get overwritten on save", () => {
  for (const bad of ["{", "{}", [null], [{id:"p",caption:"Bad",art:{}}], JSON.stringify(JSON.stringify("[]"))]) {
    const directory = [bad, JSON.stringify(sample)].map(readPortfolio);
    assert.deepEqual(directory[0], { portfolio: [], portfolioUnavailable: true });
    assert.deepEqual(portfolioUpdate(directory[0]), {});
    assert.deepEqual(directory[1].portfolio, sample);
  }
});
