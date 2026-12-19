# Diagram Behavior — Toko Seni Gypsum

Semua diagram memakai **Mermaid** (otomatis dirender di GitHub / VS Code dengan ekstensi Mermaid).

Daftar isi: 1. Use Case · 2. Activity CRUD · 3. Activity Chat AI · 4. Sequence CRUD · 5. Sequence Chat AI · 6. State Chat UI · 7. State Request Chat (backend)

---

## 1. Use Case Diagram

Mermaid tidak punya tipe use case native, jadi digambar dengan flowchart (aktor = kotak, use case = oval).

```mermaid
flowchart LR
    PG(["Pengunjung / Admin Toko"])
    GM(["Google Gemini API"])
    DB(["MySQL"])

    subgraph SYS["Sistem Web Toko Seni Gypsum"]
        UC1(["Lihat beranda & katalog produk"])
        UC2(["Lihat daftar produk (halaman kelola)"])
        UC3(["Tambah produk"])
        UC4(["Ubah produk"])
        UC5(["Hapus produk"])
        UC6(["Validasi data produk"])
        UC7(["Bertanya ke AI Assistant"])
        UC8(["Tanya produk tertentu"])
        UC9(["Cek status server"])
        UC10(["Filter guardrail & rate limit"])
        UC11(["Susun konteks dari database"])
    end

    PG --- UC1
    PG --- UC2
    PG --- UC3
    PG --- UC4
    PG --- UC5
    PG --- UC7
    PG --- UC9

    UC3 -. "include" .-> UC6
    UC4 -. "include" .-> UC6
    UC7 -. "include" .-> UC10
    UC7 -. "include" .-> UC11
    UC8 -. "extend" .-> UC7

    UC1 --- DB
    UC2 --- DB
    UC3 --- DB
    UC4 --- DB
    UC5 --- DB
    UC11 --- DB
    UC7 --- GM
```

| Use case | Endpoint / Halaman |
|---|---|
| Lihat beranda | `GET /` |
| Lihat / kelola produk | `GET /produk` + `GET /api/produk` |
| Tambah produk | `POST /api/produk` |
| Ubah produk | `PUT /api/produk/:id` |
| Hapus produk | `DELETE /api/produk/:id` |
| Tanya AI | `GET /bantuan` + `POST /api/chat` |
| Tanya produk ini | `GET /bantuan?produk=:id` |
| Cek status | `GET /api/status`, `GET /health` |

---

## 2. Activity Diagram — CRUD Produk (contoh Tambah / Ubah)

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna mengisi form produk]
    B --> C{Mode edit?}
    C -- Ya --> D["Kirim PUT /api/produk/:id"]
    C -- Tidak --> E["Kirim POST /api/produk"]
    D --> F{"ID valid?<br/>parseId"}
    F -- Tidak --> X1["400: ID harus bilangan bulat positif"]
    F -- Ya --> G
    E --> G["validateProduk(body)"]
    G --> H{Ada error validasi?}
    H -- Ya --> X2["400: Data tidak valid + daftar errors"]
    H -- Tidak --> I{Mode edit?}
    I -- Ya --> J["ProductModel.getById(id)"]
    J --> K{Produk ada?}
    K -- Tidak --> X3["404: Produk tidak ditemukan"]
    K -- Ya --> L["ProductModel.update(id, data)"]
    I -- Tidak --> M["ProductModel.create(data)"]
    L --> N["200: Produk berhasil diperbarui"]
    M --> O["201: Produk berhasil ditambahkan"]
    N --> P["Frontend: notifikasi sukses, reset form, muat ulang tabel"]
    O --> P
    X1 --> Q["Frontend: notifikasi error"]
    X2 --> Q
    X3 --> Q
    P --> Z([Selesai])
    Q --> Z
```

**Hapus produk:** `DELETE /api/produk/:id` → `parseId` (400 jika salah) → `ProductModel.remove(id)` → 404 jika tidak ada baris terhapus, selain itu 200.

---

## 3. Activity Diagram — Chat AI Assistant

```mermaid
flowchart TD
    A([Pengguna mengirim pesan]) --> B["Frontend: POST /api/chat<br/>{message, history}"]
    B --> C["logger: catat request"]
    C --> D["express.json (batas 20kb)"]
    D --> E{"rateLimiter:<br/>lebih dari 20 req/menit per IP?"}
    E -- Ya --> R429["429 + header Retry-After"]
    E -- Tidak --> F{"validateChatInput:<br/>message string, tidak kosong,<br/>maks 300 karakter, history valid?"}
    F -- Tidak --> R400["400: pesan tidak valid"]
    F -- Ya --> G["sanitizeText + potong history (maks 6 giliran)"]
    G --> H{"chatGuardrail.inspect:<br/>prompt injection / off-topic?"}
    H -- Ya --> RG["200 source=guardrail<br/>(Gemini TIDAK dipanggil)"]
    H -- Tidak --> I["cleanHistory (buang giliran bermasalah)"]
    I --> J["chatController.kirimPesan"]
    J --> K["geminiService.buildContext<br/>(ambil produk dari DB)"]
    K --> L{"API key terisi?"}
    L -- Tidak --> R503a["503 NO_API_KEY"]
    L -- Ya --> M["POST ke Gemini (timeout 30s)"]
    M --> N{Respons OK?}
    N -- "5xx / jaringan" --> O{"Masih ada retry?<br/>(maks 1x)"}
    O -- Ya --> M
    O -- Tidak --> RERR["503 / 504 / 429 / 502<br/>pesan aman untuk pengguna"]
    N -- "429 / 4xx / timeout" --> RERR
    N -- Ya --> P{"Diblokir safety<br/>atau teks kosong?"}
    P -- "Diblokir" --> RG2["200 source=guardrail"]
    P -- "Kosong" --> R502["502 EMPTY_RESPONSE"]
    P -- "Ada teks" --> Q{"Mengandung CANARY /<br/>DATA_TOKO (kebocoran)?"}
    Q -- Ya --> RG2
    Q -- Tidak --> RS["200 source=gemini + reply"]
    RS --> U["Frontend: tampilkan bubble jawaban"]
    RG --> U
    RG2 --> U
    R429 --> V["Frontend: tampilkan error + tombol ulang"]
    R400 --> V
    R503a --> V
    RERR --> V
    R502 --> V
```

---

## 4. Sequence Diagram — CRUD Produk (Tambah Produk)

```mermaid
sequenceDiagram
    autonumber
    actor U as Pengguna
    participant B as Browser (produk.ejs)
    participant L as logger
    participant R as apiRoutes
    participant C as apiController
    participant V as validator
    participant M as ProductModel
    participant DB as MySQL

    U->>B: Buka /produk
    B->>R: GET /api/produk
    R->>C: getProduk
    C->>M: getAll()
    M->>DB: SELECT ... ORDER BY id
    DB-->>M: baris produk
    M-->>C: array produk
    C-->>B: 200 {status, total, data}
    B-->>U: Render tabel

    U->>B: Isi form lalu submit
    B->>L: POST /api/produk (JSON)
    L->>R: lanjut
    R->>C: createProduk
    C->>V: validateProduk(body)
    alt data tidak valid
        V-->>C: errors[]
        C-->>B: 400 {message, errors}
        B-->>U: Notifikasi error
    else data valid
        V-->>C: data bersih
        C->>M: create(data)
        M->>DB: INSERT INTO produk
        DB-->>M: id baru
        M->>DB: SELECT by id
        DB-->>M: produk
        M-->>C: produk
        C-->>B: 201 {message, data}
        B->>R: GET /api/produk (muat ulang)
        R-->>B: 200 daftar terbaru
        B-->>U: Notifikasi sukses + tabel terbaru
    end
    L-->>L: Cetak [timestamp] METHOD path - Status (ms)
```

---

## 5. Sequence Diagram — Chat AI Assistant

```mermaid
sequenceDiagram
    autonumber
    actor U as Pengguna
    participant B as Browser (bantuan.ejs)
    participant RL as rateLimiter
    participant VI as validateChatInput
    participant GR as chatGuardrail
    participant CC as chatController
    participant GS as geminiService
    participant PM as ProductModel
    participant DB as MySQL
    participant G as Gemini API

    U->>B: Ketik pertanyaan / klik chip
    B->>RL: POST /api/chat {message, history}
    alt melebihi batas
        RL-->>B: 429 + Retry-After
    else lolos
        RL->>VI: next()
        alt input tidak valid
            VI-->>B: 400 {success:false, message}
        else valid
            VI->>GR: req.chatInput
            alt prompt injection / off-topic
                GR-->>B: 200 {source: guardrail, reply: penolakan}
            else aman
                GR->>CC: kirimPesan (history dibersihkan)
                CC->>GS: generateReply(message, history)
                GS->>PM: getAll()
                PM->>DB: SELECT produk
                DB-->>PM: daftar produk
                PM-->>GS: produk
                GS->>GS: buildContext + buildContents + buildRequestBody
                loop maks 1 retry untuk 5xx / jaringan
                    GS->>G: POST generateContent (x-goog-api-key)
                    G-->>GS: respons / error
                end
                alt gagal
                    GS-->>CC: throw GeminiError
                    CC-->>B: status 429/502/503/504 + pesan aman
                else sukses
                    GS->>GS: extractReply (cek blokir & kebocoran CANARY)
                    GS-->>CC: {reply, source}
                    CC-->>B: 200 {success:true, data:{reply, source}}
                end
            end
        end
    end
    B-->>U: Tampilkan bubble jawaban atau pesan error + tombol ulang
```

---

## 6. State Diagram — Antarmuka Chat (frontend)

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Mengirim : submit form / klik chip
    Mengirim --> Loading : tambah bubble user, input & chip dinonaktifkan
    Loading --> Berhasil : respons sukses (reply)
    Loading --> Error : HTTP error / timeout / jaringan
    Berhasil --> Idle : tampilkan bubble jawaban, aktifkan input
    Error --> Idle : tampilkan pesan error, aktifkan input
    Error --> Mengirim : klik tombol ulang
```

---

## 7. State Diagram — Siklus Request Chat (backend)

```mermaid
stateDiagram-v2
    [*] --> Diterima
    Diterima --> DitolakRateLimit : melebihi 20 req/menit
    Diterima --> Divalidasi
    Divalidasi --> DitolakInput : tidak valid (400)
    Divalidasi --> Diperiksa : lolos validasi
    Diperiksa --> DitolakGuardrail : injection / off-topic (200 guardrail)
    Diperiksa --> MenyusunKonteks : aman
    MenyusunKonteks --> MemanggilGemini : produk diambil dari DB
    MemanggilGemini --> MemanggilGemini : retry (maks 1x)
    MemanggilGemini --> GagalAI : error / timeout
    MemanggilGemini --> MemeriksaOutput : respons diterima
    MemeriksaOutput --> DitolakGuardrail : diblokir / bocor CANARY
    MemeriksaOutput --> GagalAI : kosong (502)
    MemeriksaOutput --> Sukses : teks aman
    DitolakRateLimit --> [*]
    DitolakInput --> [*]
    DitolakGuardrail --> [*]
    GagalAI --> [*]
    Sukses --> [*]
```
