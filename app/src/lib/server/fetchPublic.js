import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { brotliDecompressSync, gunzipSync, inflateSync } from 'node:zlib';

// Opens a link someone typed. The server can reach places a visitor cannot, so private addresses are refused.
export class SourceError extends Error {}

const MAX_BYTES = 25 * 1024 * 1024;
const blocked = new net.BlockList();
for (const [range, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]]) blocked.addSubnet(range, bits, 'ipv4');
for (const [range, bits] of [['2001::', 32], ['2001:db8::', 32], ['2002::', 16]]) blocked.addSubnet(range, bits, 'ipv6');
const globalV6 = new net.BlockList();
globalV6.addSubnet('2000::', 3, 'ipv6');

export function isPublicAddress(address) {
  const family = net.isIP(address);
  if (family === 4) return !blocked.check(address, 'ipv4');
  return family === 6 && globalV6.check(address, 'ipv6') && !blocked.check(address, 'ipv6');
}

const NOT_PUBLIC = 'This link is not on the public internet.';

function checkUrl(value, base, allow) {
  let url;
  try { url = new URL(value, base); } catch { throw new SourceError('Enter a full link, such as https://arxiv.org/abs/1706.03762.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new SourceError('Use a link that starts with https://.');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (allow === isPublicAddress && url.port) throw new SourceError(NOT_PUBLIC);
  if (net.isIP(host) && !allow(host)) throw new SourceError(NOT_PUBLIC);
  return url;
}

function open(url, allow, signal) {
  return new Promise((resolve, reject) => {
    const request = (url.protocol === 'https:' ? https : http).get(url, {
      signal,
      agent: false,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; DocumentReader/1.0)', Accept: 'application/pdf,text/html,text/plain;q=0.9,*/*;q=0.5', 'Accept-Encoding': 'gzip, br' },
      // The address that was checked is the address that is used.
      lookup: (host, options, done) => dns.lookup(host, { ...options, all: true }, (err, found) => {
        const usable = err ? [] : found.filter((a) => allow(a.address));
        if (err || !usable.length) done(err || new SourceError(NOT_PUBLIC));
        else if (options.all) done(null, usable);
        else done(null, usable[0].address, usable[0].family);
      }),
    }, resolve);
    request.on('error', reject);
  });
}

const DECODE = { gzip: gunzipSync, 'x-gzip': gunzipSync, br: brotliDecompressSync, deflate: inflateSync };

export async function fetchPublic(value, { allow = isPublicAddress, maxBytes = MAX_BYTES } = {}) {
  const signal = AbortSignal.timeout(25_000);
  let url = checkUrl(value, undefined, allow);
  try {
    for (let hop = 0; hop < 6; hop++) {
      const res = await open(url, allow, signal);
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.destroy();
        url = checkUrl(res.headers.location, url, allow);
        continue;
      }
      if (res.statusCode !== 200) {
        res.destroy();
        throw new SourceError([404, 410].includes(res.statusCode)
          ? 'There is no page at this link. Check it and try again.'
          : 'This site does not let apps read the paper. Download the PDF yourself and upload it here.');
      }
      const chunks = [];
      let size = 0;
      for await (const chunk of res) {
        size += chunk.length;
        if (size > maxBytes) { res.destroy(); throw new SourceError(`This file is over ${Math.round(maxBytes / 1024 / 1024)} MB. Upload a shorter part instead.`); }
        chunks.push(chunk);
      }
      let body = Buffer.concat(chunks);
      const decode = DECODE[res.headers['content-encoding']];
      if (decode) body = decode(body, { maxOutputLength: maxBytes });
      return { url: url.href, type: String(res.headers['content-type'] || '').toLowerCase(), body };
    }
  } catch (err) {
    if (err instanceof SourceError) throw err;
    if (signal.aborted) throw new SourceError('This site took too long to answer. Download the PDF and upload it here.');
    throw new SourceError('This link could not be opened. Check it, or download the PDF and upload it here.');
  }
  throw new SourceError('This link redirects too many times.');
}
