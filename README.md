# Live Poll — Stellar Level 2

On-chain polling dApp di **Stellar Testnet**. Smart contract Soroban (Rust) menyimpan pertanyaan, opsi, dan hitungan suara; frontend React membaca hasilnya secara live dan mengirim vote lewat wallet browser.

Satu wallet hanya bisa vote sekali — dijaga di level kontrak, bukan di UI.

| | |
|---|---|
| **Contract ID** | `CCLKE53FN7DRCQCDAFUZT25VJFUKPQI6T3GSXJ34T6BDV4PT66AGVFVS` |
| **Network** | Stellar Testnet |
| **Explorer** | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCLKE53FN7DRCQCDAFUZT25VJFUKPQI6T3GSXJ34T6BDV4PT66AGVFVS) |

---

## Tampilan

| Poll + hasil live | Pilih wallet |
|---|---|
| ![Poll](docs/01-poll.png) | ![Connect wallet](docs/02-connect-wallet.png) |

| Approval di Freighter | Setelah vote |
|---|---|
| ![Approve](docs/03-freighter-approve.png) | ![Sudah vote](docs/04-after-vote.png) |

---

## Struktur

```
level-2-stellar/
├── contract/              # Soroban smart contract (Rust)
│   ├── src/lib.rs         # kontrak LivePoll
│   ├── src/test.rs        # 5 unit test
│   └── test_snapshots/    # snapshot biaya/footprint hasil test
├── frontend/              # Vite + React 19 + TypeScript
│   └── src/
│       ├── lib/           # soroban.ts, contract.ts, wallet.ts, events.ts, errors.ts
│       ├── hooks/usePoll.ts
│       └── components/
└── docs/                  # screenshot
```

---

## Smart Contract

`contract/src/lib.rs`

### Fungsi

| Fungsi | Tipe | Keterangan |
|---|---|---|
| `initialize(admin, question, options)` | write | Setup sekali jalan. Butuh auth admin. Menolak kalau sudah pernah diinisialisasi. |
| `vote(voter, option_index) -> u32` | write | Butuh signature voter. Return hitungan baru opsi tsb. Emit event `vote`. |
| `get_question() -> String` | read | Gratis (simulasi). |
| `get_options() -> Vec<String>` | read | Gratis. |
| `get_results() -> Vec<u32>` | read | Gratis. |
| `has_voted(voter) -> bool` | read | Gratis. |

### Error

| Kode | Nama | Kapan |
|---|---|---|
| 1 | `AlreadyInitialized` | `initialize` dipanggil dua kali |
| 2 | `NotInitialized` | `vote` sebelum di-initialize |
| 3 | `AlreadyVoted` | Address yang sama vote dua kali |
| 4 | `InvalidOption` | `option_index` di luar jangkauan |

### Event

```rust
env.events().publish((symbol_short!("vote"), option_index), (voter, new_count));
```

Topics: `["vote", option_index]` · Data: `(voter_address, new_count)`

Dipakai frontend lewat `getEvents` RPC untuk feed "Recent votes".

### Test

```bash
cd contract
cargo test
```

5 test, semuanya lolos — happy path vote, double-initialize ditolak, double-vote ditolak, opsi di luar jangkauan ditolak, dan state awal ter-zero dengan benar.

---

## Frontend

Vite 8 + React 19 + TypeScript, wallet lewat [Stellar Wallets Kit](https://github.com/Creit-Tech/Stellar-Wallets-Kit) (Freighter, xBull, Albedo, Rabet).

### Jalankan lokal

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Buka http://localhost:5173

### Environment Variables

File `.env` harus ada di dalam `frontend/`, bukan di root repo — Vite membacanya relatif terhadap `vite.config.ts`.

| Variable | Wajib | Default kalau kosong |
|---|---|---|
| `VITE_CONTRACT_ID` | **Ya** | tidak ada — app ter-build tapi semua contract call gagal |
| `VITE_RPC_URL` | Tidak | `https://soroban-testnet.stellar.org` |
| `VITE_HORIZON_URL` | Tidak | `https://horizon-testnet.stellar.org` |

Ketiganya prefix `VITE_` — artinya di-inline ke bundle JS dan terlihat publik di browser. Aman di sini karena semuanya nilai publik. Jangan pernah menaruh secret key di variabel `VITE_*`.

### Script

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | `tsc -b && vite build` → `dist/` |
| `npm run preview` | Preview hasil build |
| `npm run lint` | oxlint |

---

## Pakai aplikasinya

1. Install [Freighter](https://www.freighter.app/) dan set ke **Testnet**
2. Danai akun lewat [Friendbot](https://friendbot.stellar.org/) — minimal 1 XLM
3. Klik **Connect Wallet**, pilih wallet
4. Klik **Vote** pada salah satu opsi, setujui di wallet

Hasil poll refresh otomatis tiap 5 detik, jadi tab lain ikut ter-update.

---

## Deploy ke Vercel

Ini monorepo, jadi kuncinya satu setting:

| Setting | Value |
|---|---|
| **Root Directory** | `frontend` |
| Framework Preset | Vite (auto-detect) |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Folder `contract/` diabaikan total — Vercel tidak mencoba build Rust.

Lalu tambahkan `VITE_CONTRACT_ID` di **Settings → Environment Variables**. `.env` tidak ikut ter-commit (kena `.gitignore`), jadi env var harus diisi lewat dashboard.

Opsional — supaya commit yang cuma menyentuh `contract/` tidak memicu rebuild, isi **Settings → Git → Ignored Build Step**:

```bash
git diff --quiet HEAD^ HEAD -- frontend/
```

---

## Deploy ulang kontrak

Butuh [Stellar CLI](https://developers.stellar.org/docs/tools/developer-tools/cli/stellar-cli) dan target `wasm32v1-none`.

```bash
cd contract
stellar contract build

stellar contract deploy \
  --wasm target/wasm32v1-none/release/live_poll.wasm \
  --source <identity> \
  --network testnet

stellar contract invoke \
  --id <CONTRACT_ID> \
  --source <identity> \
  --network testnet \
  -- initialize \
  --admin <ADDRESS> \
  --question "What's your favorite Stellar wallet?" \
  --options '["Freighter","xBull","Albedo","Rabet"]'
```

Setelah itu update `VITE_CONTRACT_ID` di `frontend/.env` dan di Vercel.

---

## Catatan teknis

**Kenapa "Recent votes" bisa kosong padahal hasil poll sudah ada isinya.** Feed dibangun dari `getEvents` RPC dengan jendela `startLedger = latest - 5000` (`frontend/src/lib/events.ts`). 5000 ledger ≈ 7 jam. Vote yang lebih lama dari itu tidak akan muncul di feed, walaupun hitungannya tetap benar karena `get_results()` membaca langsung dari storage kontrak. RPC testnet sendiri menyimpan event jauh lebih lama (~7 hari), jadi angka 5000 bisa dinaikkan kalau mau feed yang lebih panjang.

**Read gratis, write berbayar.** `get_*` dan `has_voted` dijalankan lewat simulasi RPC — tidak butuh wallet, tidak butuh XLM. Hanya `vote` yang jadi transaksi sungguhan.

**Cek saldo sebelum kirim.** `castVote` memanggil `assertSufficientBalance` dulu lewat Horizon, supaya error "kurang XLM" muncul sebagai pesan yang jelas, bukan kegagalan di tengah simulasi.
