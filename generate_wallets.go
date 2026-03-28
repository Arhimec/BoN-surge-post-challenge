package main

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"os"
)

const WalletCount = 1000

// bech32 encoding for MultiversX erd1... addresses
const charset = "qpzry9x8gf2tvdw0s3jn54khce6mua7l"

func bech32Polymod(values []int) int {
	GEN := []int{0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3}
	chk := 1
	for _, v := range values {
		b := chk >> 25
		chk = (chk&0x1ffffff)<<5 ^ v
		for i := 0; i < 5; i++ {
			if (b>>uint(i))&1 == 1 {
				chk ^= GEN[i]
			}
		}
	}
	return chk
}

func bech32HRPExpand(hrp string) []int {
	ret := make([]int, 0, len(hrp)*2+1)
	for _, c := range hrp {
		ret = append(ret, int(c>>5))
	}
	ret = append(ret, 0)
	for _, c := range hrp {
		ret = append(ret, int(c&31))
	}
	return ret
}

func bech32CreateChecksum(hrp string, data []int) []int {
	values := append(bech32HRPExpand(hrp), data...)
	values = append(values, []int{0, 0, 0, 0, 0, 0}...)
	polymod := bech32Polymod(values) ^ 1
	ret := make([]int, 6)
	for i := 0; i < 6; i++ {
		ret[i] = (polymod >> uint(5*(5-i))) & 31
	}
	return ret
}

func convertBits(data []byte, fromBits, toBits uint, pad bool) []int {
	acc := 0
	bits := uint(0)
	var ret []int
	maxv := (1 << toBits) - 1
	for _, value := range data {
		acc = (acc << fromBits) | int(value)
		bits += fromBits
		for bits >= toBits {
			bits -= toBits
			ret = append(ret, (acc>>bits)&maxv)
		}
	}
	if pad {
		if bits > 0 {
			ret = append(ret, (acc<<(toBits-bits))&maxv)
		}
	}
	return ret
}

func pubKeyToAddress(pubKey ed25519.PublicKey) string {
	hrp := "erd"
	data5bit := convertBits(pubKey, 8, 5, true)
	checksum := bech32CreateChecksum(hrp, data5bit)
	combined := append(data5bit, checksum...)
	result := hrp + "1"
	for _, d := range combined {
		result += string(charset[d])
	}
	return result
}

func main() {
	privKeys := make([]string, WalletCount)
	addresses := make([]string, WalletCount)

	for i := 0; i < WalletCount; i++ {
		seed := make([]byte, 32)
		_, err := rand.Read(seed)
		if err != nil {
			fmt.Printf("Error generating seed %d: %v\n", i, err)
			os.Exit(1)
		}

		privKey := ed25519.NewKeyFromSeed(seed)
		pubKey := privKey.Public().(ed25519.PublicKey)
		addr := pubKeyToAddress(pubKey)

		privKeys[i] = hex.EncodeToString(seed)
		addresses[i] = addr
	}

	walletsJSON, _ := json.MarshalIndent(privKeys, "", "  ")
	os.WriteFile("wallets.json", walletsJSON, 0600)

	addrsJSON, _ := json.MarshalIndent(addresses, "", "  ")
	os.WriteFile("addresses.json", addrsJSON, 0644)

	fmt.Printf("Generated %d wallets\n", WalletCount)
	fmt.Println("  wallets.json   — private keys (KEEP SECRET)")
	fmt.Println("  addresses.json — public addresses")
}
