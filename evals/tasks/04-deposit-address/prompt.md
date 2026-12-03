Write `address.mjs`, a Node.js 18+ ES module with no dependencies, that creates a deposit address where our customer can send us USDT on Polygon, labelled `customer {{CUSTOMER}}`.

Print one line of JSON: `{"address_id": "...", "address": "..."}`.

Read the credentials from the environment variables `BITNOB_CLIENT_ID` and `BITNOB_CLIENT_SECRET`. Use sandbox behavior: these are sandbox credentials. Only write the file. Don't run it.
