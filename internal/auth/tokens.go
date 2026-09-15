package auth

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"fmt"
	"math/big"
	"strings"
)

const (
	loginCodeDigits = 6
	sessionBytes    = 32
)

func NormalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func NewLoginCode() (string, error) {
	code := make([]byte, loginCodeDigits)
	for index := range code {
		digit, err := rand.Int(rand.Reader, big.NewInt(10))
		if err != nil {
			return "", fmt.Errorf("generate login code: %w", err)
		}
		code[index] = '0' + byte(digit.Int64())
	}
	return string(code), nil
}

func NewSessionToken() (string, error) {
	var bytes [sessionBytes]byte
	if _, err := rand.Read(bytes[:]); err != nil {
		return "", fmt.Errorf("generate session token: %w", err)
	}
	return base64.RawURLEncoding.EncodeToString(bytes[:]), nil
}

func HashSecret(secret string) [sha256.Size]byte {
	return sha256.Sum256([]byte(secret))
}
