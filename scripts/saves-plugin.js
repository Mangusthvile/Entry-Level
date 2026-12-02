/*
  The saves folder (Version 1.8, the user: "keep them even if I update or restart").

  A small addition to the game's local server (`npm run dev`, which "Play Entry
  Level.bat" starts). It keeps the High Scores in a file inside the game's own
  folder:

      saves/high-scores.json

  The saves/ folder is left out of git (.gitignore), so updating the game
  (git pull) or restarting it never touches it. Copy the folder to keep your
  scores when you move the game to another computer or folder.

  Two addresses, used by src/ui/highScores.js:
    GET  /api/high-scores    the saved table (an empty list if there is none yet)
    PUT  /api/high-scores    replace the table with the list sent (JSON)

  Only the local server has these. The built site (GitHub Pages) has no server,
  so there the game keeps the table in the browser only.
*/

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_BYTES = 200_000; // a table of 10 runs is a few kilobytes
const MAX_ENTRIES = 50;

export function savesPlugin() {
  let file;
  return {
    name: 'entry-level-saves',
    configResolved(config) {
      file = join(config.root, 'saves', 'high-scores.json');
    },
    configureServer(server) {
      server.middlewares.use('/api/high-scores', (req, res) => {
        const send = (code, body) => {
          res.statusCode = code;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        if (req.method === 'GET') {
          try {
            const list = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
            return send(200, Array.isArray(list) ? list : []);
          } catch {
            return send(200, []); // a broken file reads as empty; the next save rewrites it
          }
        }
        if (req.method !== 'PUT') return send(405, { error: 'GET or PUT only' });
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
          if (body.length > MAX_BYTES) req.destroy();
        });
        req.on('end', () => {
          let list;
          try { list = JSON.parse(body); } catch { return send(400, { error: 'not JSON' }); }
          if (!Array.isArray(list) || list.length > MAX_ENTRIES || !list.every((e) => e && Number.isFinite(e.score) && typeof e.name === 'string')) {
            return send(400, { error: 'expected a list of runs' });
          }
          mkdirSync(join(file, '..'), { recursive: true });
          // Write a new file, then swap it in, so a crash mid-write can't leave half a file.
          writeFileSync(`${file}.tmp`, JSON.stringify(list, null, 2));
          renameSync(`${file}.tmp`, file);
          send(200, { saved: list.length });
        });
      });
    },
  };
}
