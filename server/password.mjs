import { randomBytes } from "node:crypto";
import { openDatabase, hashPassword } from "./storage.mjs";

const password = randomBytes(18).toString("base64url");
const db = openDatabase();
db.prepare("INSERT INTO settings VALUES ('password', ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value")
  .run(hashPassword(password));
db.close();
console.log("New local CMS password:", password);
console.log("Save this password for /admin. Running this command again resets it.");
