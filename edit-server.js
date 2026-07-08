const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const indexPath = path.join(root, "index.html");
const port = 8788;

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function encodeText(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function editableEntries(html) {
  const pattern =
    /<(h1|h2|h3|p|li|strong|span|time|figcaption)\b([^>]*)>([\s\S]*?)<\/\1>/g;
  const entries = [];
  let match;

  while ((match = pattern.exec(html))) {
    const [full, tag, attrs, inner] = match;
    if (attrs.includes("class=\"editor-status\"")) continue;
    if (inner.includes("<")) continue;

    entries.push({
      start: match.index,
      end: match.index + full.length,
      tag,
      attrs,
      inner,
    });
  }

  return entries;
}

function saveEdits(edits) {
  if (edits.length === 0) return;

  const html = fs.readFileSync(indexPath, "utf8");
  const entries = editableEntries(html);
  const byId = new Map(edits.map((edit) => [Number(edit.id), String(edit.text ?? "")]));
  let nextHtml = "";
  let cursor = 0;

  entries.forEach((entry, index) => {
    nextHtml += html.slice(cursor, entry.start);
    const nextText = byId.has(index) ? encodeText(byId.get(index)) : entry.inner;
    nextHtml += `<${entry.tag}${entry.attrs}>${nextText}</${entry.tag}>`;
    cursor = entry.end;
  });

  nextHtml += html.slice(cursor);
  fs.writeFileSync(indexPath, nextHtml, "utf8");
}

const server = http.createServer((request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return;
  }

  if (request.method !== "POST" || request.url !== "/save") {
    response.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({ ok: false, error: "Not found" }));
    return;
  }

  let body = "";
  request.on("data", (chunk) => {
    body += chunk;
    if (body.length > 1024 * 1024) request.destroy();
  });

  request.on("end", () => {
    try {
      const payload = JSON.parse(body);
      if (!Array.isArray(payload.edits)) {
        throw new Error("Invalid edits");
      }
      saveEdits(payload.edits);
      response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ ok: true }));
    } catch (error) {
      response.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ ok: false, error: error.message }));
    }
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Edit save server: http://127.0.0.1:${port}`);
});
