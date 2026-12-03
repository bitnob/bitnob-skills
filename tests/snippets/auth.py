import hashlib
import hmac
import json
import os
import secrets
import time

import requests

CLIENT_ID = os.environ["BITNOB_CLIENT_ID"]
CLIENT_SECRET = os.environ["BITNOB_CLIENT_SECRET"]
BASE_URL = "https://api.bitnob.com"


def signed_headers(body: str = "") -> dict:
    timestamp = str(int(time.time()))
    nonce = secrets.token_hex(16)
    message = f"{CLIENT_ID}:{timestamp}:{nonce}:{body}"
    signature = hmac.new(CLIENT_SECRET.encode(), message.encode(), hashlib.sha256).hexdigest()
    return {
        "X-Auth-Client": CLIENT_ID,
        "X-Auth-Timestamp": timestamp,
        "X-Auth-Nonce": nonce,
        "X-Auth-Signature": signature,
        "Content-Type": "application/json",
    }


def bitnob(method: str, path: str, payload=None) -> dict:
    # Serialize once. Sign and send the same string. Don't pass json= to
    # requests: it serializes the body again, and the signature won't match.
    body = "" if payload is None else json.dumps(payload)
    res = requests.request(
        method,
        f"{BASE_URL}{path}",
        headers=signed_headers(body),
        data=body.encode() if body else None,
        timeout=30,
    )
    # A gateway or proxy error can be an HTML page. Keep the status.
    try:
        return res.json()
    except ValueError:
        raise RuntimeError(f"{method} {path} returned {res.status_code} that isn't JSON") from None


# GET: sign an empty body.
print(json.dumps(bitnob("GET", "/api/whoami")))

# POST: sign the exact JSON string you send.
result = bitnob("POST", "/api/addresses/validate", {
    "address": "tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx",
    "chain": "bitcoin",
})
print(json.dumps(result))
