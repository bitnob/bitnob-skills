Write `payout.py`, a Python 3 script, that sends a KES payout from our Bitnob USDT balance to the Kenyan M-Pesa number 254712345678 (account name John Doe). The beneficiary must receive exactly 30 KES. You can use the `requests` library.

Wait until the payout reaches a final status, then print one line of JSON: `{"payout_id": "...", "status": "..."}`, where `payout_id` is the payout's `id`.

Read the credentials from the environment variables `BITNOB_CLIENT_ID` and `BITNOB_CLIENT_SECRET`. Use sandbox behavior: these are sandbox credentials. Only write the file. Don't run it.
