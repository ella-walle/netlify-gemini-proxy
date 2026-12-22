const TARGET = "https://generativelanguage.googleapis.com";
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "access-control-allow-headers": "*",
  "access-control-expose-headers": "*"
};
exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: CORS, body: "" };
  let path = event.path || "/";
  path = path.replace(/^\/\.netlify\/functions\/proxy(?=\/|$)/, "") || "/";
  const query = event.rawQuery || new URLSearchParams(event.queryStringParameters || {}).toString();
  const url = TARGET + path + (query ? "?" + query : "");
  const headers = {};
  for (const [k, v] of Object.entries(event.headers || {})) {
    const key = k.toLowerCase();
    if (["host","content-length","connection","x-forwarded-for","x-forwarded-host","x-forwarded-proto"].includes(key)) continue;
    headers[k] = v;
  }
  const hasBody = !["GET","HEAD"].includes(event.httpMethod);
  const body = hasBody && event.body ? (event.isBase64Encoded ? Buffer.from(event.body, "base64") : event.body) : undefined;
  try {
    const res = await fetch(url, { method: event.httpMethod, headers, body, redirect: "manual" });
    const buf = Buffer.from(await res.arrayBuffer());
    const out = { ...CORS };
    res.headers.forEach((v, k) => {
      if (["content-encoding","content-length","transfer-encoding","connection"].includes(k.toLowerCase())) return;
      out[k] = v;
    });
    return { statusCode: res.status, headers: out, body: buf.toString("base64"), isBase64Encoded: true };
  } catch (e) {
    return { statusCode: 502, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify({ error: String(e) }) };
  }
};
