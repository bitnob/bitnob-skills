import hashlib, hmac, json, os, secrets, time, uuid
import requests

def bitnob(method, path, payload=None):
    body = "" if payload is None else json.dumps(payload)
    ts, nonce = str(int(time.time())), secrets.token_hex(16)
    cid = os.environ["BITNOB_CLIENT_ID"]
    sig = hmac.new(os.environ["BITNOB_CLIENT_SECRET"].encode(), f"{cid}:{ts}:{nonce}:{body}".encode(), hashlib.sha256).hexdigest()
    res = requests.request(method, f"https://api.bitnob.com{path}", data=body.encode() if body else None, timeout=30, headers={
        "X-Auth-Client": cid, "X-Auth-Timestamp": ts, "X-Auth-Nonce": nonce, "X-Auth-Signature": sig, "Content-Type": "application/json"})
    res.raise_for_status()
    return res.json()

reference = f"payout-{uuid.uuid4()}"
quote = bitnob("POST", "/api/payouts/quotes", {"from_asset": "USDT", "to_currency": "KES", "country": "KE", "source": "offchain",
    "settlement_amount": "30", "reference": reference, "payment_reason": "Invoice payment"})["data"]["payout"]
bitnob("POST", f"/api/payouts/{quote['quote_id']}/initialize", {"reference": reference, "payment_reason": "Invoice payment",
    "beneficiary": {"destination_type": "mobile_money", "network": "mpesa", "account_name": "John Doe", "account_number": "254712345678", "country": "KE"}})
payout = bitnob("POST", f"/api/payouts/{quote['quote_id']}/finalize")["data"]["payout"]
while payout["status"] not in ("SUCCESS", "FAILED", "EXPIRED"):
    time.sleep(2)
    payout = bitnob("GET", f"/api/payouts/{payout['id']}")["data"]["payout"]
print(json.dumps({"payout_id": payout["id"], "status": payout["status"]}))
