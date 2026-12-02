# REST Query Console

A dependency-free browser interface for sending SQL statements to a REST endpoint. It supports hierarchical and table-oriented query routes, basic authentication, result rendering, and CSV export.

## Run

Serve this directory with any static HTTP server and open the page in a modern browser. Configure the endpoint address, credentials, and data model in the connection panel. The selected endpoint must allow browser requests from the page origin.

Run the test suite with:

```sh
npm test
```

## Privacy

The page sends requests directly from the browser to the configured endpoint. It does not persist credentials or query history. Use HTTPS when requests cross an untrusted network.
