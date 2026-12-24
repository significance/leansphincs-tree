import { expect, test } from "vitest";
import { createSession } from "./session";
import { leafOf, sign } from "./toy";

test("flipping any bit twice restores the original message", () => {
  const session = createSession();
  const initial = session.state.msg;
  for (let i = 0; i < 8; i++) {
    session.flip(i);
    expect(session.state.msg[i]).not.toBe(initial[i]);
    session.flip(i);
    expect(session.state.msg).toBe(initial);
  }
});

test("history keeps distinct messages in order and clears independently", () => {
  const session = createSession();
  const { state } = session;
  const first = state.msg;
  session.save();
  session.flip(0);
  const second = state.msg;
  session.save();
  session.flip(0);
  session.save();
  expect(state.history.map((entry) => entry.m)).toEqual([first, second]);
  session.clear();
  expect(state.history).toEqual([]);
  expect(state.msg).toBe(first);
});

test("selection belongs to the current session", () => {
  const a = createSession(),
    b = createSession();
  a.select("msg");
  a.flip(1);
  expect(a.state.sel).toBe("msg");
  expect(b.state.sel).toBeNull();
});

test("replay restores bits without reordering, and forget removes only that sig", () => {
  const session = createSession();
  session.save();
  const first = session.state.msg;
  session.flip(0);
  session.save();
  const second = session.state.msg;
  session.replay(first);
  expect(session.state.msg).toBe(first);
  expect(session.state.history.map((entry) => entry.m)).toEqual([
    first,
    second,
  ]);
  session.forget(first);
  expect(session.state.history.map((entry) => entry.m)).toEqual([second]);
  expect(session.state.msg).toBe(first);
});

test("Birthday clash finds a different message on the current leaf", () => {
  const session = createSession();
  const first = session.sig.value;
  session.clash();
  const second = session.sig.value;
  expect(second.m).not.toBe(first.m);
  expect(second.index).toBe(first.index);
  expect(session.state.history.map((entry) => entry.m)).toEqual([
    first.m,
    second.m,
  ]);
});

test("leafOf matches the leaf chosen by a full sig", () => {
  for (let value = 0; value < 256; value += 7) {
    const m = value.toString(2).padStart(8, "0");
    expect(leafOf(m)).toBe(sign(m).index);
  }
});
