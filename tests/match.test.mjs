import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import fengari from "fengari";
const { lua, lauxlib, lualib, to_luastring, to_jsstring } = fengari;
const source = await readFile(
  new URL("../src/lib/match.ts", import.meta.url),
  "utf8",
);
const script = source.match(/export const matchScript = `([\s\S]*?)`;/)[1];
const presenceSource = await readFile(
  new URL("../src/lib/presence.ts", import.meta.url),
  "utf8",
);
const presenceScript = presenceSource.match(
  /export const presenceScript = `([\s\S]*?)`;/,
)[1];

// Run the actual production Lua in a VM, with an in-memory Redis command/TTL adapter.
// This verifies transitions locally; it is not an Upstash integration test.
function push(L, value) {
  if (value === null || value === undefined) lua.lua_pushboolean(L, false);
  else if (typeof value === "string")
    lua.lua_pushstring(L, to_luastring(value));
  else if (typeof value === "number") lua.lua_pushnumber(L, value);
  else if (typeof value === "boolean") lua.lua_pushboolean(L, value);
  else {
    lua.lua_newtable(L);
    for (const [key, item] of Object.entries(value)) {
      push(L, Array.isArray(value) ? Number(key) + 1 : key);
      push(L, item);
      lua.lua_settable(L, -3);
    }
  }
}
function read(L, index) {
  const type = lua.lua_type(L, index);
  if (type === lua.LUA_TSTRING) return to_jsstring(lua.lua_tostring(L, index));
  if (type === lua.LUA_TNUMBER) return lua.lua_tonumber(L, index);
  if (type === lua.LUA_TBOOLEAN) return lua.lua_toboolean(L, index);
  if (type === lua.LUA_TTABLE) {
    const absolute = lua.lua_absindex(L, index),
      entries = [];
    lua.lua_pushnil(L);
    while (lua.lua_next(L, absolute)) {
      entries.push([read(L, -2), read(L, -1)]);
      lua.lua_pop(L, 1);
    }
    if (entries.length && entries.every(([k]) => typeof k === "number"))
      return entries.sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    return Object.fromEntries(entries);
  }
  return null;
}
function setup() {
  const store = new Map();
  let now = 0,
    commands = 0;
  function get(key) {
    const item = store.get(key);
    if (item?.expires && item.expires <= now) {
      store.delete(key);
      return undefined;
    }
    return item?.value;
  }
  function set(key, value, seconds) {
    store.set(key, { value, expires: seconds ? now + seconds : undefined });
  }
  function command(cmd, ...args) {
    commands++;
    const [key, ...rest] = args;
    const value = get(key);
    switch (cmd) {
      case "INCR": {
        const next = Number(value || 0) + 1;
        if (value === undefined) set(key, next);
        else store.get(key).value = next;
        return next;
      }
      case "GET":
        return value ?? false;
      case "SET":
        set(key, rest[0], rest[1] === "EX" ? rest[2] : undefined);
        return "OK";
      case "DEL":
        return args.reduce((count, k) => count + Number(store.delete(k)), 0);
      case "EXPIRE":
        if (value === undefined) return 0;
        store.get(key).expires = now + rest[0];
        return 1;
      case "EXISTS":
        return Number(value !== undefined);
      case "ZADD": {
        const z = value ?? new Map();
        z.set(rest[1], rest[0]);
        if (!value) set(key, z);
        return 1;
      }
      case "ZRANGE": {
        const sorted = [...(value ?? new Map())]
          .sort((a, b) => a[1] - b[1])
          .map(([k]) => k);
        return sorted.slice(rest[0], rest[1] === -1 ? undefined : rest[1] + 1);
      }
      case "ZREM":
        return rest.reduce(
          (count, k) => count + Number(value?.delete(k) || false),
          0,
        );
      case "ZCARD":
        return value?.size ?? 0;
      case "ZREMRANGEBYSCORE": {
        let count = 0;
        for (const [member, score] of value ?? [])
          if (
            score >= (rest[0] === "-inf" ? -Infinity : Number(rest[0])) &&
            score <= Number(rest[1])
          ) {
            value.delete(member);
            count++;
          }
        return count;
      }
      case "LLEN":
        return value?.length ?? 0;
      case "RPUSH": {
        const list = value ?? [];
        list.push(rest[0]);
        if (!value) set(key, list);
        return list.length;
      }
      case "LRANGE":
        return (value ?? []).slice(
          rest[0],
          rest[1] === -1 ? undefined : rest[1] + 1,
        );
      default:
        throw new Error(`Unsupported Redis command ${cmd}`);
    }
  }
  function run(id, action, input = {}, code = script, args) {
    const L = lauxlib.luaL_newstate();
    lualib.luaL_openlibs(L);
    lua.lua_newtable(L);
    lua.lua_pushjsfunction(L, (L) => {
      push(L, JSON.stringify(read(L, 1)));
      return 1;
    });
    lua.lua_setfield(L, -2, to_luastring("encode"));
    lua.lua_pushjsfunction(L, (L) => {
      push(L, JSON.parse(read(L, 1)));
      return 1;
    });
    lua.lua_setfield(L, -2, to_luastring("decode"));
    lua.lua_setglobal(L, to_luastring("cjson"));
    lua.lua_newtable(L);
    lua.lua_pushjsfunction(L, (L) => {
      const args = Array.from({ length: lua.lua_gettop(L) }, (_, i) =>
        read(L, i + 1),
      );
      push(L, command(...args));
      return 1;
    });
    lua.lua_setfield(L, -2, to_luastring("call"));
    lua.lua_setglobal(L, to_luastring("redis"));
    push(L, args || [id, action, JSON.stringify(input), now * 1000]);
    lua.lua_setglobal(L, to_luastring("ARGV"));
    const status = lauxlib.luaL_dostring(L, to_luastring(code));
    assert.equal(status, lua.LUA_OK, status !== lua.LUA_OK ? read(L, -1) : "");
    return JSON.parse(read(L, -1));
  }
  return {
    run,
    commandCount: () => commands,
    get,
    stats: (id = "") =>
      run("", "", {}, presenceScript, ["anonify:", id, now * 1000]),
    tick: (seconds) => {
      now += seconds;
    },
  };
}
const person = (extra = {}) => ({
  gender: "male",
  seeking: "all",
  same: false,
  artists: ["artist-a"],
  artist: "Artist A",
  pub: "public-key",
  room: crypto.randomUUID(),
  ...extra,
});

test("Reunion links isolate participants from public matching and other links", () => {
  const { run } = setup();
  run("public", "join", person());
  assert.equal(
    run("private-a", "join", person({ rendezvous: "secret-one" })).status,
    "waiting",
  );
  assert.equal(
    run("other", "join", person({ rendezvous: "secret-two" })).status,
    "waiting",
  );
  assert.equal(
    run("private-b", "join", person({ rendezvous: "secret-one" })).status,
    "matched",
  );
  assert.equal(run("public", "poll").status, "waiting");
  assert.equal(run("other", "poll").status, "waiting");
});

test("Live counts deduplicate sessions, exclude guests and expire absent members", () => {
  const { stats, tick } = setup();
  assert.equal(stats().online, 0);
  assert.equal(stats("a").online, 1);
  assert.equal(stats("a").online, 1);
  assert.equal(stats("b").online, 2);
  tick(30);
  stats("a");
  tick(16);
  assert.equal(stats().online, 1);
  tick(30);
  assert.equal(stats().online, 0);
});
test("Active chat count requires both peers and drops immediately on end", () => {
  const { run, stats, tick } = setup();
  run("a", "join", person());
  run("b", "join", person());
  assert.equal(stats().chats, 1);
  tick(30);
  run("a", "poll");
  tick(16);
  assert.equal(stats().chats, 0);
  run("a", "end");
  run("c", "join", person());
  run("d", "join", person());
  assert.equal(stats().chats, 1);
  run("c", "end");
  assert.equal(stats().chats, 0);
});

test("Genre-only preferences match without any listening activity", () => {
  const { run } = setup();
  run(
    "a",
    "join",
    person({ same: true, artists: [], history: [], genres: ["Metal"] }),
  );
  assert.equal(
    run(
      "b",
      "join",
      person({ same: true, artists: [], history: [], genres: ["Caz"] }),
    ).status,
    "waiting",
  );
  assert.equal(
    run(
      "c",
      "join",
      person({ same: true, artists: [], history: [], genres: ["Metal"] }),
    ).status,
    "matched",
  );
});

test("Shared artist IDs outrank a genre-only candidate", () => {
  const { run } = setup();
  run(
    "genre",
    "join",
    person({
      gender: "female",
      seeking: "male",
      artists: [],
      history: [],
      genres: ["Rock"],
    }),
  );
  run(
    "artist",
    "join",
    person({
      gender: "female",
      seeking: "male",
      artists: ["id-a"],
      history: ["id-a"],
      genres: [],
      nickname: "Rockçı Panda",
    }),
  );
  const match = run(
    "me",
    "join",
    person({
      gender: "male",
      seeking: "female",
      same: true,
      artists: ["id-a"],
      history: ["id-a"],
      genres: ["Rock"],
    }),
  );
  assert.equal(match.peer.nickname, "Rockçı Panda");
});

test("Selected artists match a peer's history and preserve the peer's own filter", () => {
  const { run } = setup();
  run(
    "a",
    "join",
    person({
      same: true,
      artists: ["metallica"],
      history: ["metallica", "queen"],
    }),
  );
  assert.equal(
    run(
      "b",
      "join",
      person({
        same: true,
        artists: ["queen"],
        history: ["metallica", "queen"],
        nickname: "Metalci Sincap",
        favorites: ["Queen"],
      }),
    ).status,
    "matched",
  );
  assert.equal(run("a", "poll").peer.nickname, "Metalci Sincap");
});

test("Recent listening takes precedence over an older favorite-only candidate", () => {
  const { run } = setup();
  run(
    "favorite",
    "join",
    person({
      gender: "female",
      seeking: "male",
      history: ["favorite"],
      artists: ["favorite"],
    }),
  );
  run(
    "recent",
    "join",
    person({
      gender: "female",
      seeking: "male",
      history: ["recent"],
      artists: ["recent"],
      nickname: "Cazcı Tilki",
    }),
  );
  const result = run(
    "listener",
    "join",
    person({
      gender: "male",
      seeking: "female",
      same: true,
      history: ["recent", "favorite"],
      artists: ["recent", "favorite"],
    }),
  );
  assert.equal(result.peer.nickname, "Cazcı Tilki");
  assert.equal(run("favorite", "poll").status, "waiting");
});

test("Mutual preferences and same-artist restriction apply to both participants", () => {
  const { run } = setup();
  assert.equal(
    run("a", "join", person({ seeking: "female", same: true })).status,
    "waiting",
  );
  assert.equal(
    run("b", "join", person({ gender: "female", artists: ["artist-b"] }))
      .status,
    "waiting",
  );
  assert.equal(
    run("c", "join", person({ gender: "female", seeking: "female" })).status,
    "matched",
  ); // b/c both accept women
  assert.equal(run("a", "poll").status, "waiting");
  assert.equal(
    run("d", "join", person({ gender: "female", seeking: "male" })).status,
    "matched",
  );
  assert.equal(run("a", "poll").status, "matched");
});
test("Encrypted relay cursors, heartbeat retention and explicit deletion", () => {
  const { run, get, tick } = setup();
  run("a", "join", person());
  const matched = run("b", "join", person({ artists: ["different"] }));
  assert.equal(matched.status, "matched");
  const sent = run("a", "send", { iv: "nonce", data: "ciphertext", cursor: 0 });
  assert.equal(sent.cursor, 1);
  assert.equal(
    JSON.parse(run("b", "poll", { cursor: 0 }).messages[0]).data,
    "ciphertext",
  );
  assert.deepEqual(run("b", "poll", { cursor: 1 }).messages, {});
  for (let i = 0; i < 10; i++) {
    tick(20);
    run("a", "poll", { cursor: 1 });
    run("b", "poll", { cursor: 1 });
  }
  assert.equal(get(`anonify:messages:${matched.room}`).length, 1);
  run("a", "end");
  assert.equal(run("b", "poll").status, "ended");
  assert.equal(get(`anonify:messages:${matched.room}`), undefined);
  assert.equal(get(`anonify:room:${matched.room}`), undefined);
});
test("Abandoned searches and rooms expire; reload starts a fresh key exchange", () => {
  const { run, tick, get } = setup();
  run("a", "join", person());
  tick(46);
  assert.equal(run("a", "poll").status, "ended");
  run("b", "join", person());
  assert.equal(run("c", "join", person()).status, "matched");
  assert.equal(
    run("b", "join", person({ pub: "fresh-key" })).status,
    "waiting",
  );
  assert.equal(run("c", "poll").status, "ended");
  const match = run("d", "join", person());
  run("d", "send", { iv: "nonce", data: "ciphertext" });
  tick(46);
  assert.equal(run("b", "poll").status, "ended");
  assert.equal(get(`anonify:messages:${match.room}`), undefined);
  run("e", "join", person());
  const last = run("f", "join", person());
  run("e", "send", { iv: "nonce", data: "ciphertext" });
  tick(121);
  assert.equal(get(`anonify:messages:${last.room}`), undefined);
});

test("Quiet polls avoid heartbeat writes and duplicate reads", () => {
  const db = setup();
  db.run("a", "join", person());
  let before = db.commandCount();
  db.run("a", "poll");
  assert.equal(db.commandCount() - before, 3);
  db.run("b", "join", person());
  before = db.commandCount();
  db.run("a", "poll");
  assert.equal(db.commandCount() - before, 6);
});

test("Music search automatically widens after 30 seconds without resetting encryption", () => {
  const { run, tick } = setup();
  run(
    "a",
    "join",
    person({ same: true, artists: ["rock"], pub: "original-key" }),
  );
  run("b", "join", person({ same: true, artists: ["pop"] }));
  tick(24);
  assert.equal(run("a", "poll").status, "waiting");
  run("b", "poll");
  tick(6);
  const result = run("a", "poll");
  assert.equal(result.status, "matched");
  assert.equal(run("b", "poll").peer.pub, "original-key");
});
test("Fallback preserves mutual gender preferences and a new peer's music window", () => {
  const { run, tick } = setup();
  run(
    "a",
    "join",
    person({ same: true, artists: ["rock"], seeking: "female" }),
  );
  tick(24);
  run("a", "poll");
  run("b", "join", person({ same: true, gender: "female", artists: ["pop"] }));
  run(
    "c",
    "join",
    person({ gender: "male", seeking: "male", artists: ["other"] }),
  );
  tick(6);
  assert.equal(run("a", "poll").status, "waiting");
  assert.equal(run("b", "poll").status, "waiting");
  tick(24);
  const matched = run("b", "poll");
  assert.equal(matched.status, "matched");
  assert.equal(run("c", "poll").status, "waiting");
});
