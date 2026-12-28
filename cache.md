# How HTTP caching works

The `Cache-Control` response header specifies the rules for storing and reusing a response. A server uses the `private` directive to keep personalized responses out of shared caches.

## Freshness

A response with `max-age=60` is fresh while its age is under 60 seconds. If it arrives with age zero, the browser can normally reuse it for the next minute.

## Storage rules

With `no-cache`, the browser may keep a copy but must validate it before reuse. With `no-store`, the browser must avoid storing the response.

## Checking a saved copy

The browser uses a conditional GET request to check whether a saved copy is still current. The browser can send an identifier called an `ETag` back in an `If-None-Match` header.

## Reading the reply

If the version still matches, the server can reply with `304 Not Modified` and no body. If the version has changed, the server can reply with `200 OK` and the updated body.
