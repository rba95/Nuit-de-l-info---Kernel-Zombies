const { serveMuseum } = require("../server.js");

module.exports = (request, response) => {
  const url = new URL(request.url, "http://127.0.0.1");
  const id = url.searchParams.get("vitrine");
  url.pathname = id === null ? "/api/vitrines" : `/api/vitrines/${encodeURIComponent(id)}`;
  return serveMuseum(request, response, url);
};
