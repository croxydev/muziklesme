import crypto from "node:crypto";
import { pgPool } from "./postgres";

type Payload = Record<string, any>;
const compatible = (a: Payload, b: Payload) =>
  (a.seeking === "all" || a.seeking === b.gender) &&
  (b.seeking === "all" || b.seeking === a.gender);
const shared = (a: Payload, b: Payload) => {
  const aa = new Set([...(a.history || []), ...(a.genres || [])]);
  return [...(b.history || []), ...(b.genres || [])].some((x) => aa.has(x));
};
export async function postgresChat(
  sessionId: string,
  action: string,
  input: Payload,
  cursor = 0,
) {
  const client = await pgPool.connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(713421)");
    await client.query("delete from chat_rooms where expires_at < now()");
    await client.query("delete from waiting_users where heartbeat_at < now()-interval '45 seconds'");
    if (action === "end") {
      await client.query("delete from waiting_users where session_id=$1", [
        sessionId,
      ]);
      const rooms = await client.query(
        "select room_id from chat_members where session_id=$1",
        [sessionId],
      );
      for (const row of rooms.rows)
        await client.query("delete from chat_rooms where id=$1", [row.room_id]);
      await client.query("delete from chat_members where session_id=$1", [
        sessionId,
      ]);
      await client.query("commit");
      return { status: "ended" };
    }
    if (action === "join") {
      await client.query("delete from waiting_users where session_id=$1", [
        sessionId,
      ]);
      const candidates = await client.query(
        "select session_id,payload from waiting_users where session_id<>$1 order by started_at for update skip locked",
        [sessionId],
      );
      const me = input;
      const candidate = candidates.rows.find((r) => {
        const other = r.payload;
        return (
          compatible(me, other) &&
          (!me.same || shared(me, other)) &&
          (!other.same || shared(me, other))
        );
      });
      if (!candidate) {
        await client.query(
          "insert into waiting_users(session_id,payload) values($1,$2)",
          [sessionId, me],
        );
        await client.query("commit");
        return { status: "waiting" };
      }
      const room = crypto.randomUUID();
      await client.query(
        "delete from waiting_users where session_id in ($1,$2)",
        [sessionId, candidate.session_id],
      );
      await client.query("insert into chat_rooms(id) values($1)", [room]);
      await client.query(
        "insert into chat_members(room_id,session_id,peer_session_id,payload) values($1,$2,$3,$4),($1,$3,$2,$5)",
        [room, sessionId, candidate.session_id, me, candidate.payload],
      );
      await client.query("commit");
      return {
        status: "matched",
        room,
        peer: candidate.payload,
        self: sessionId,
        messages: [],
        cursor: 0,
      };
    }
    const member = await client.query(
      "select room_id,peer_session_id from chat_members where session_id=$1",
      [sessionId],
    );
    if (!member.rowCount) {
      await client.query("rollback");
      const waiting = await client.query("update waiting_users set heartbeat_at=now() where session_id=$1 returning session_id", [sessionId]);
      return { status: waiting.rowCount ? "waiting" : "ended" };
    }
    const room = member.rows[0].room_id;
    await client.query("update chat_rooms set expires_at=now()+interval '2 minutes' where id=$1", [room]);
    const peer = await client.query(
      "select payload from chat_members where session_id=$1",
      [member.rows[0].peer_session_id],
    );
    if (action === "send") {
      if (input.throttle === "message") {
        const rate = await client.query(
          "select last_message_at from rate_limits where session_id=$1 for update",
          [sessionId],
        );
        if (
          rate.rows[0]?.last_message_at &&
          Date.now() - new Date(rate.rows[0].last_message_at).getTime() < 3000
        )
          throw new Error("Mesaj göndermek için 3 saniye bekle.");
        await client.query(
          "insert into rate_limits(session_id,last_message_at) values($1,now()) on conflict(session_id) do update set last_message_at=now()",
          [sessionId],
        );
      }
      await client.query(
        "insert into encrypted_messages(room_id,sender_id,envelope) values($1,$2,$3)",
        [room, sessionId, { iv: input.iv, data: input.data }],
      );
    }
    await client.query(
      "update chat_members set last_seen_at=now() where session_id=$1",
      [sessionId],
    );
    const messages = await client.query(
      "select json_build_object('sender',sender_id,'iv',envelope->>'iv','data',envelope->>'data') as value from encrypted_messages where room_id=$1 order by id offset $2",
      [room, cursor],
    );
    await client.query("commit");
    return {
      status: "matched",
      room,
      peer: peer.rows[0]?.payload,
      self: sessionId,
      messages: messages.rows.map((r) => r.value),
      cursor: cursor + (messages.rowCount ?? 0),
    };
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
