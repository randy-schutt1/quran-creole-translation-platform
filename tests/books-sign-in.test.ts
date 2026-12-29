import test from "node:test";
import assert from "node:assert/strict";
import {
  hasAtLeast,
  openBooksPerson,
  openBooksTicket,
  roleFromBooks,
  signBooksPerson,
  signBooksTicket,
  signCookie,
  verifyCookieDetailed,
} from "../lib/auth/gate.ts";

const ID = "3457e2ee-9d40-44d7-af46-5137cc374059";
const DAY = 24 * 60 * 60 * 1000;

test("a ticket says who it is, for one minute", async () => {
  const text = await signBooksTicket({ name: "Chèk Ayiti «é»", role: "u", person: ID });
  const ticket = await openBooksTicket(text);
  assert.equal(ticket?.name, "Chèk Ayiti «é»");
  assert.equal(ticket?.role, "u");
  assert.equal(ticket?.person, ID);
  assert.equal(await openBooksTicket(text, Date.now() + 61_000), null);
});

test("a changed ticket is refused", async () => {
  const text = await signBooksTicket({ name: "x", role: "c", person: null });
  const [, mac] = text.split(".");
  const forged = btoa(JSON.stringify({ name: "x", role: "a", person: null, nonce: "n", expires: Date.now() + 9999 }));
  assert.equal(await openBooksTicket(`${forged}.${mac}`), null);
  for (const bad of [undefined, "", ".", "x", "x.y"]) assert.equal(await openBooksTicket(bad), null);
});

test("a ticket, a person cookie and a session cookie never stand in for one another", async () => {
  const session = await signCookie("a");
  const person = await signBooksPerson(ID);
  const ticket = await signBooksTicket({ name: "x", role: "a", person: null });
  assert.equal(await openBooksPerson(person), ID);
  assert.equal(await openBooksPerson(ticket), null);
  assert.equal(await openBooksPerson(session), null);
  assert.equal(await openBooksTicket(person), null);
  assert.equal(await openBooksTicket(session), null);
  assert.equal((await verifyCookieDetailed(ticket)).ok, false);
  assert.equal((await verifyCookieDetailed(person)).ok, false);
});

test("a shorter session ends on time; a password session still lasts 30 days", async () => {
  const short = await signCookie("u", 7 * DAY);
  const long = await signCookie("u");
  assert.equal((await verifyCookieDetailed(short)).ok, true);
  const now = Date.now;
  try {
    Date.now = () => now() + 8 * DAY;
    assert.equal((await verifyCookieDetailed(short)).ok, false);
    assert.equal((await verifyCookieDetailed(long)).ok, true);
  } finally {
    Date.now = now;
  }
});

test("only people who may approve chapters may approve verses", () => {
  assert.equal(roleFromBooks({ role: "admin", can_approve: false }), "a");
  assert.equal(roleFromBooks({ role: "sheikh", can_approve: true }), "u");
  assert.equal(roleFromBooks({ role: "imam", can_approve: true }), "u");
  assert.equal(roleFromBooks({ role: "imam", can_approve: false }), "c");
  assert.equal(roleFromBooks({ role: "viewer", can_approve: true }), "c");
  assert.equal(hasAtLeast("u", "c"), true);
  assert.equal(hasAtLeast("c", "u"), false);
  assert.equal(hasAtLeast(null, "c"), false);
});
