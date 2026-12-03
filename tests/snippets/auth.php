<?php

const BASE_URL = "https://api.bitnob.com";

function signedHeaders(string $body = ""): array
{
    $clientId = getenv("BITNOB_CLIENT_ID");
    $timestamp = (string) time();
    $nonce = bin2hex(random_bytes(16));
    $signature = hash_hmac("sha256", "{$clientId}:{$timestamp}:{$nonce}:{$body}", getenv("BITNOB_CLIENT_SECRET"));
    return [
        "X-Auth-Client: {$clientId}",
        "X-Auth-Timestamp: {$timestamp}",
        "X-Auth-Nonce: {$nonce}",
        "X-Auth-Signature: {$signature}",
        "Content-Type: application/json",
    ];
}

function bitnob(string $method, string $path, ?array $payload = null): string
{
    // Serialize once. Sign and send the same string.
    $body = $payload === null ? "" : json_encode($payload, JSON_UNESCAPED_SLASHES);
    $ch = curl_init(BASE_URL . $path);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => signedHeaders($body),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30,
    ]);
    if ($body !== "") {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    }
    $response = curl_exec($ch);
    if ($response === false) {
        throw new RuntimeException(curl_error($ch));
    }
    return $response;
}

// GET: sign an empty body.
echo bitnob("GET", "/api/whoami"), PHP_EOL;

// POST: sign the exact JSON string you send.
echo bitnob("POST", "/api/addresses/validate", [
    "address" => "tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx",
    "chain" => "bitcoin",
]), PHP_EOL;
