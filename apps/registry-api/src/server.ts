import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

import { closeServerPersistence } from '@simplify-dev/server-persistence/server';
import { createRequestHandler } from './app.js';

export function startServer(env: NodeJS.ProcessEnv = process.env) {
  const requestHandler = createRequestHandler({ env });
  const server = createServer((request, response) => {
    void requestHandler(request, response);
  });

  const port = Number(env.PORT || 3002);
  const hostname = env.HOSTNAME ?? '0.0.0.0';

  server.listen(port, hostname, () => {
    console.log(`registry-api listening on ${hostname}:${port}`);
  });

  server.on('error', (error: unknown) => {
    console.error('registry-api server error', error);
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    server.close((error) => {
      void closeServerPersistence().finally(() => {
        if (error) {
          console.error('registry-api shutdown error', error);
          process.exitCode = 1;
        }
      });
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer();
}
