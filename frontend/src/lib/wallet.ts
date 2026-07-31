import { StellarWalletsKit, KitEventType } from "@creit.tech/stellar-wallets-kit";
import { FreighterModule } from "@creit.tech/stellar-wallets-kit/modules/freighter";
import { xBullModule } from "@creit.tech/stellar-wallets-kit/modules/xbull";
import { AlbedoModule } from "@creit.tech/stellar-wallets-kit/modules/albedo";
import { RabetModule } from "@creit.tech/stellar-wallets-kit/modules/rabet";
import { Networks } from "@creit.tech/stellar-wallets-kit/types";

let initialized = false;

/** Sets up the kit with several wallet options (Freighter, xBull, Albedo, Rabet). */
export function initWalletKit(): void {
  if (initialized) return;
  StellarWalletsKit.init({
    network: Networks.TESTNET,
    modules: [new FreighterModule(), new xBullModule(), new AlbedoModule(), new RabetModule()],
  });
  initialized = true;
}

/** Opens the wallet-selection modal and returns the connected address. */
export async function connectWallet(): Promise<string> {
  initWalletKit();
  const { address } = await StellarWalletsKit.authModal();
  return address;
}

export async function disconnectWallet(): Promise<void> {
  await StellarWalletsKit.disconnect();
}

export function onWalletStateChange(
  callback: (address: string | undefined) => void,
): () => void {
  initWalletKit();
  return StellarWalletsKit.on(KitEventType.STATE_UPDATED, (event) => {
    callback(event.payload.address);
  });
}

/** Matches the `signTransaction` shape expected by `@stellar/stellar-sdk`'s contract Client. */
export async function signWithKit(
  xdr: string,
  opts?: { networkPassphrase?: string; address?: string },
): Promise<{ signedTxXdr: string; signerAddress?: string }> {
  return StellarWalletsKit.signTransaction(xdr, opts);
}
