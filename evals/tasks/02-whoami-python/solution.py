import hashlib, hmac, json, os, secrets, time
import requests

client_id = os.environ["BITNOB_CLIENT_ID"]
timestamp = str(int(time.time()))
nonce = secrets.token_hex(16)
signature = hmac.new(os.environ["BITNOB_CLIENT_SECRET"].encode(), f"{client_id}:{timestamp}:{nonce}:".encode(), hashlib.sha256).hexdigest()
res = requests.get("https://api.bitnob.com/api/whoami", headers={
    "X-Auth-Client": client_id, "X-Auth-Timestamp": timestamp, "X-Auth-Nonce": nonce, "X-Auth-Signature": signature,
}, timeout=30)
print(json.dumps(res.json()))
