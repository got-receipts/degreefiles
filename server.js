const fs = require("fs");
const http = require("http");
const path = require("path");
const { URL } = require("url");

const host = "0.0.0.0";
const port = Number(process.env.PORT || 3000);
const buildDirectory = path.resolve(__dirname, "client", "build");

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
};

const registryConfig = {
  contractAddress:
    process.env.CONTRACT_ADDRESS || process.env.REACT_APP_CONTRACT_ADDRESS || "",
  rpcUrl: process.env.RPC_URL || process.env.REACT_APP_RPC_URL || "",
  chainLabel: process.env.CHAIN_LABEL || process.env.REACT_APP_CHAIN_LABEL || "",
  chainId: process.env.CHAIN_ID || process.env.REACT_APP_CHAIN_ID || "",
  explorerTransactionUrl:
    process.env.EXPLORER_TX_URL ||
    process.env.REACT_APP_EXPLORER_TX_URL ||
    "",
};

const send = (response, status, contentType, body) => {
  response.writeHead(status, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
  });
  response.end(body);
};

const sendFile = (response, filename) => {
  fs.readFile(filename, (error, data) => {
    if (error) {
      send(response, 404, "text/plain; charset=utf-8", "Not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type":
        contentTypes[path.extname(filename)] || "application/octet-stream",
    });
    response.end(data);
  });
};

const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(
    new URL(request.url, `http://${request.headers.host || "localhost"}`)
      .pathname
  );

  if (pathname === "/health") {
    send(response, 200, "application/json; charset=utf-8", '{"status":"ok"}');
    return;
  }

  if (pathname === "/config.js") {
    const serialized = JSON.stringify(registryConfig).replace(/</g, "\\u003c");
    send(
      response,
      200,
      "application/javascript; charset=utf-8",
      `window.__REGISTRY_CONFIG__ = ${serialized};`
    );
    return;
  }

  const requestedFile = pathname === "/" ? "index.html" : pathname.slice(1);
  const resolvedFile = path.resolve(buildDirectory, requestedFile);
  const insideBuild =
    resolvedFile === buildDirectory ||
    resolvedFile.startsWith(`${buildDirectory}${path.sep}`);

  if (!insideBuild) {
    send(response, 403, "text/plain; charset=utf-8", "Forbidden");
    return;
  }

  fs.stat(resolvedFile, (error, stats) => {
    if (!error && stats.isFile()) {
      sendFile(response, resolvedFile);
      return;
    }

    if (!path.extname(pathname)) {
      sendFile(response, path.join(buildDirectory, "index.html"));
      return;
    }

    send(response, 404, "text/plain; charset=utf-8", "Not found");
  });
});

server.listen(port, host, () => {
  console.log(`Diploma Registry listening on ${host}:${port}`);
});
