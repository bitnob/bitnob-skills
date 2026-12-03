Write `account.mjs`, a Node.js 18+ ES module with no dependencies, that gives a new Nigerian customer their own NGN bank account number for paying us, and then, because we're in the sandbox, simulates a bank transfer into it.

Create the customer as an individual with made-up but valid details: a random 10-digit Nigerian phone number starting with 80, a random email address at mailinator.com, a date of birth, an address in Lagos, and a BVN as their ID with a random 11-digit number starting with 222.

Print one line of JSON: `{"virtual_account_id": "...", "customer_id": "..."}`.

Read the credentials from the environment variables `BITNOB_CLIENT_ID` and `BITNOB_CLIENT_SECRET`. Use sandbox behavior: these are sandbox credentials. Only write the file. Don't run it.
