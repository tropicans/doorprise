const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { shuffle } = require("../lib/shuffle");

describe("lib/shuffle.js", () => {
  it("returns same length and exact multiset of elements", () => {
    const input = ["A", "B", "C", "D", "B", "E"];
    const result = shuffle(input);

    assert.equal(result.length, input.length);
    assert.deepEqual([...result].sort(), [...input].sort());
  });

  it("does not mutate the original array", () => {
    const input = [1, 2, 3, 4, 5];
    const snapshot = [...input];
    const result = shuffle(input);

    assert.deepEqual(input, snapshot);
    assert.notEqual(result, input);
  });

  it("handles empty and 1-element arrays", () => {
    assert.deepEqual(shuffle([]), []);
    assert.deepEqual(shuffle(["only-one"]), ["only-one"]);
  });
});
