# How HTTP caching works

When you revisit a page, the browser can often skip a download. The `Cache-Control` header tells it when that’s safe.

## Freshness

A response with `max-age=60` is fresh while its age is under 60 seconds. If it arrives with age zero, the browser can normally reuse it for the next minute.

## Storage and validation

With `no-cache`, the browser may keep a copy but must validate it before reuse. By contrast, `no-store` tells the cache to avoid storing the response.

The browser can send an identifier called an `ETag` back in an `If-None-Match` header. If the version still matches, the server can reply with `304 Not Modified` and no body.
