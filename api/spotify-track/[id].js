// Vercel port of the Cloudflare route: same parser and guards (deployment/cloudflare/spotify-playlist.mjs).
import {spotifyTrackRelease} from '../../deployment/cloudflare/spotify-playlist.mjs';

export default async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] ?? req.headers.host ?? 'localhost';
  const url = new URL(req.url, `https://${host}`);
  // Vercel appends the dynamic segment as ?id=…; drop only that so the "no query" rule still applies to callers.
  if (url.searchParams.get('id') === url.pathname.split('/').pop()) url.searchParams.delete('id');
  const controller = new AbortController();
  req.on('close', () => { if (!res.writableEnded) controller.abort(); });
  const headers = new Headers();
  for (const name of ['origin', 'sec-fetch-site']) if (typeof req.headers[name] === 'string') headers.set(name, req.headers[name]);
  const pending = [];
  const response = await spotifyTrackRelease(new Request(url, {method: req.method, headers, signal: controller.signal}), undefined, {waitUntil: work => pending.push(work)});
  res.status(response.status);
  response.headers.forEach((value, name) => res.setHeader(name, value));
  res.send(Buffer.from(await response.arrayBuffer()));
  await Promise.allSettled(pending);
}
