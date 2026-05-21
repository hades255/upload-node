import { randomBytes } from "node:crypto";
import { ethers } from "ethers";

/** 32 random bytes → "0x" + hex built with String methods only */
export function getRandomPkHex() {
  const hex = [...randomBytes(32)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return "0x" + hex;
}

export async function getAddrFromRandomPk() {
  // const wallet = ethers.Wallet.createRandom();
  const pk = getRandomPkHex();
  const wallet = new ethers.Wallet(pk);
  const address = await wallet.getAddress();
  return {
    privateKey: pk,
    addresses: [{ label: "Account 1", address }],
  };
}

// export async function getAddrFromRandomPkString() {
//   const pk = getRandomPkHex();
//   const wallet = new ethers.Wallet(pk);
//   const address = await wallet.getAddress();
//   return {
//     privateKey: pk,
//     addresses: [{ label: "Account 1", address }],
//   };
// }
