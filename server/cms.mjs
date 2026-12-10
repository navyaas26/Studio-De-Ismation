import { randomUUID } from "node:crypto";
import { contentSchema } from "../src/cms/content.mjs";
import { openDatabase, verifyPassword } from "./storage.mjs";

const cookieName = "studio_admin";
const sessionMs = 8 * 60 * 60 * 1000;
const maxImageBytes = 8 * 1024 * 1024;

function json(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(body));
}

async function readBody(request, limit) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    total += chunk.length;
    if (total > limit) {
      request.resume();
      throw Object.assign(new Error("File or request exceeds the size limit."), { status: 413 });
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function decodeJson(buffer) {
  try {
    return JSON.parse(buffer.toString());
  } catch {
    throw Object.assign(new Error("Invalid JSON."), { status: 400 });
  }
}

function imageType(bytes) {
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "image/png";
  if (bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) return "image/jpeg";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

function sessionCookie(value, maxAge) {
  return `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}`;
}

export function cms() {
  const sessions = new Map();
  let loginAfter = 0;
  let db;
  function setup(server) {
    db = openDatabase();
    server.httpServer?.once("close", () => db.close());
    server.middlewares.use((req, res, next) => {
      if (!/^\/(api\/|media\/)/.test(req.url || "")) return next();
      handle(req, res).catch(error => {
        if (!error.status) console.error(error);
        json(res, error.status || 500, { error: error.status ? error.message : "The server couldn’t complete the request." });
      });
    });
  }

  async function handle(request, response) {
    const url = new URL(request.url, "http://localhost");
    const { pathname } = url;
    const method = request.method;
    if (!["GET", "HEAD"].includes(method) &&
        (request.headers["sec-fetch-site"] === "cross-site" ||
        (request.headers.origin && request.headers.origin !== `http://${request.headers.host}`))) {
      return json(response, 403, { error: "Open the local admin directly to make changes." });
    }

    const now = Date.now();
    for (const [id, session] of sessions) {
      if (session.expiry <= now) sessions.delete(id);
    }
    const token = request.headers.cookie?.split(/; */)
      .find(value => value.startsWith(cookieName + "="))?.slice(cookieName.length + 1);
    const password = db.prepare("SELECT value FROM settings WHERE name = 'password'").get()?.value;
    const authorized = Boolean(password && sessions.get(token)?.password === password);

    if (pathname === "/api/content" && method === "GET") {
      const saved = db.prepare("SELECT body FROM content WHERE id = 1").get();
      return json(response, 200, contentSchema.parse(JSON.parse(saved.body)));
    }
    if (pathname === "/api/session" && method === "GET") {
      return json(response, 200, { authorized, configured: Boolean(password) });
    }
    if (pathname === "/api/session" && method === "POST") {
      if (!password) return json(response, 409, { error: "Run npm run admin:password to set up the local admin." });
      if (now < loginAfter) return json(response, 429, { error: "Wait a moment and try again." });
      loginAfter = now + 1000;
      const credentials = decodeJson(await readBody(request, 4096));
      if (!verifyPassword(credentials?.password, password)) {
        return json(response, 401, { error: "That password didn’t match." });
      }
      const id = randomUUID();
      sessions.delete(token);
      sessions.set(id, { expiry: now + sessionMs, password });
      response.setHeader("Set-Cookie", sessionCookie(id, sessionMs / 1000));
      return json(response, 200, { authorized: true });
    }
    if (pathname === "/api/session" && method === "DELETE") {
      sessions.delete(token);
      response.setHeader("Set-Cookie", sessionCookie("", 0));
      return json(response, 200, { authorized: false });
    }
    if (/^\/media\/[a-f0-9-]{36}$/.test(pathname) && ["GET", "HEAD"].includes(method)) {
      const media = db.prepare("SELECT type, bytes FROM media WHERE id = ?").get(pathname.slice(7));
      if (!media) return json(response, 404, { error: "Image not found." });
      response.writeHead(200, {
        "Content-Type": media.type, "Content-Length": media.bytes.length,
        "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"
      });
      return response.end(method === "HEAD" ? undefined : media.bytes);
    }

    if (!authorized) return json(response, 401, { error: "Sign in to continue." });
    if (pathname === "/api/content" && method === "PUT") {
      const result = contentSchema.safeParse(decodeJson(await readBody(request, 4 * 1024 * 1024)));
      if (!result.success) {
        const issue = result.error.issues[0];
        return json(response, 422, { error: issue.path.join(" › ") + " — " + issue.message });
      }
      const current = result.data.revision;
      const updated = { ...result.data, revision: current + 1 };
      const change = db.prepare("UPDATE content SET revision = ?, body = ? WHERE id = 1 AND revision = ?")
        .run(updated.revision, JSON.stringify(updated), current);
      if (!change.changes) return json(response, 409, { error: "Content changed in another tab. Reload before saving again." });
      return json(response, 200, updated);
    }
    if (pathname === "/api/media" && method === "POST") {
      const bytes = await readBody(request, maxImageBytes);
      const type = imageType(bytes);
      if (!type) return json(response, 415, { error: "Choose a JPEG, PNG, or WebP image." });
      const id = randomUUID();
      db.prepare("INSERT INTO media VALUES (?, ?, ?)").run(id, type, bytes);
      return json(response, 201, { src: "/media/" + id });
    }
    return json(response, 404, { error: "This endpoint does not exist." });
  }

  return { name: "studio-local-cms", configureServer: setup, configurePreviewServer: setup };
}
