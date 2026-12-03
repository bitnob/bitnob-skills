package main

import (
	"bytes"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strconv"
	"time"
)

const baseURL = "https://api.bitnob.com"

func signedHeaders(body string) http.Header {
	clientID := os.Getenv("BITNOB_CLIENT_ID")
	timestamp := strconv.FormatInt(time.Now().Unix(), 10)
	nonceBytes := make([]byte, 16)
	if _, err := rand.Read(nonceBytes); err != nil {
		panic(err)
	}
	nonce := hex.EncodeToString(nonceBytes)

	mac := hmac.New(sha256.New, []byte(os.Getenv("BITNOB_CLIENT_SECRET")))
	mac.Write([]byte(clientID + ":" + timestamp + ":" + nonce + ":" + body))

	h := http.Header{}
	h.Set("X-Auth-Client", clientID)
	h.Set("X-Auth-Timestamp", timestamp)
	h.Set("X-Auth-Nonce", nonce)
	h.Set("X-Auth-Signature", hex.EncodeToString(mac.Sum(nil)))
	h.Set("Content-Type", "application/json")
	return h
}

func bitnob(method, path string, payload any) (string, error) {
	// Serialize once. Sign and send the same bytes.
	body := ""
	if payload != nil {
		b, err := json.Marshal(payload)
		if err != nil {
			return "", err
		}
		body = string(b)
	}
	req, err := http.NewRequest(method, baseURL+path, bytes.NewBufferString(body))
	if err != nil {
		return "", err
	}
	req.Header = signedHeaders(body)
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()
	out, err := io.ReadAll(res.Body)
	return string(out), err
}

func main() {
	// GET: sign an empty body.
	whoami, err := bitnob("GET", "/api/whoami", nil)
	if err != nil {
		panic(err)
	}
	fmt.Println(whoami)

	// POST: sign the exact JSON string you send.
	result, err := bitnob("POST", "/api/addresses/validate", map[string]string{
		"address": "tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx",
		"chain":   "bitcoin",
	})
	if err != nil {
		panic(err)
	}
	fmt.Println(result)
}
