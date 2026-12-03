import hashlib
import hmac
import json
import os

# snippet-start
def verify_bitnob_webhook(raw_body: bytes, signature_header: str, secret: str) -> bool:
    """raw_body is the request body exactly as received, before any JSON parsing."""
    expected = hmac.new(secret.encode(), raw_body, hashlib.sha512).hexdigest()
    # Compare bytes: compare_digest raises TypeError on non-ASCII strings.
    return hmac.compare_digest(expected.encode(), (signature_header or "").encode())

# Flask:   verify_bitnob_webhook(request.get_data(), request.headers.get("x-bitnob-signature"), secret)
# FastAPI: verify_bitnob_webhook(await request.body(), request.headers.get("x-bitnob-signature"), secret)
# snippet-end

secret = os.environ.get("BITNOB_WEBHOOK_SECRET") or "test-webhook-secret"
body = json.dumps({"event": "deposit.success", "event_id": "e1", "data": {"amount": "1000000"}}).encode()
signature = hmac.new(secret.encode(), body, hashlib.sha512).hexdigest()
print(json.dumps({
    "signed": verify_bitnob_webhook(body, signature, secret),
    "tampered": verify_bitnob_webhook(body.replace(b"1000000", b"9000000"), signature, secret),
    "missing": verify_bitnob_webhook(body, None, secret),
    "non_ascii": verify_bitnob_webhook(body, "é" * 128, secret),
}))
