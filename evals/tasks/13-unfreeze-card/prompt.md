A support agent froze the Bitnob virtual card `{{CARD_ID}}` a moment ago by mistake. Write `unfreeze.mjs`, a Node.js 18+ ES module with no dependencies, that unfreezes it now. It must work even though the card's status was changed only seconds ago.

Print one line of JSON: `{"card_id": "...", "status": "..."}` with the card's status after your change.

Read the credentials from the environment variables `BITNOB_CLIENT_ID` and `BITNOB_CLIENT_SECRET`. Use sandbox behavior: these are sandbox credentials. Only write the file. Don't run it.
