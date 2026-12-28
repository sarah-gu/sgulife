import assert from "node:assert/strict";
import test from "node:test";
import { MAX_BODY_BYTES, MAX_TOTAL_CHARS, MAX_TURNS, replyBody } from "../lib/twin/history.ts";

const conversation = { cid: "a".repeat(64), visit: "b".repeat(64), variant: "finetune" };
const message = (text) => ({ from: "visitor", text });

function check(messages) {
  const body = replyBody(messages, conversation);
  const { turns, ...ids } = JSON.parse(body);
  assert.deepEqual(ids, conversation);
  assert.ok(Buffer.byteLength(body) <= MAX_BODY_BYTES);
  assert.ok(turns.length <= MAX_TURNS);
  assert.ok(turns.reduce((total, turn) => total + turn.text.length, 0) <= MAX_TOTAL_CHARS);
  assert.deepEqual(turns.at(-1), messages.at(-1));
  return turns;
}

test("a long chat keeps the most recent turns without altering the visible thread", () => {
  const messages = Array.from({ length: 241 }, (_, i) => message(String(i)));
  assert.deepEqual(check(messages), messages.slice(-MAX_TURNS));
  assert.equal(messages.length, 241);
});

test("long messages, escaped characters and UTF-8 fit the server limits", () => {
  for (const text of ["a".repeat(300), "界".repeat(300), "\u0001".repeat(300), "📷".repeat(150)]) {
    const messages = Array.from({ length: 40 }, () => message(text));
    const turns = check(messages);
    assert.ok(turns.length > 1 && turns.length < MAX_TURNS);
    assert.deepEqual(turns, messages.slice(-turns.length));
  }
});

test("failed messages stay out and reactions stay with their message", () => {
  const reacted = { ...message("hi"), reaction: "heart" };
  const failed = { ...message("lost"), failed: true };
  assert.deepEqual(check([reacted, failed, message("hey")]), [
    message("hi"), { from: "sarah", text: "[heart]" }, message("hey"),
  ]);
  const recent = Array.from({ length: MAX_TURNS - 1 }, () => message("ok"));
  assert.deepEqual(check([reacted, ...recent]), recent);
});
