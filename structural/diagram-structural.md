# Diagram Structural — Toko Seni Gypsum

Project: Express 5 + EJS + Sequelize (MySQL) + Google Gemini.
Semua diagram memakai **Mermaid** (otomatis dirender di GitHub / VS Code dengan ekstensi Mermaid).

Daftar isi: 1.1 Class · 1.2 Object · 1.3 Component · 1.4 Deployment · Tambahan (Package, ERD, Struktur Folder)

---

## 1.1 Class Diagram

```mermaid
classDiagram
    direction LR

    class Produk {
        <<Sequelize Model>>
        +INTEGER id PK
        +STRING name
        +INTEGER price
        +STRING category
        +STRING spec
        +TIMESTAMP created_at
        +TIMESTAMP updated_at
    }

    class ProductModel {
        <<module>>
        +getAll() Promise~Array~
        +getById(id) Promise~Object~
        +create(data) Promise~Object~
        +update(id, data) Promise~Object~
        +remove(id) Promise~boolean~
    }

    class apiController {
        <<module>>
        +getStatus(req, res)
        +getProduk(req, res)
        +getProdukById(req, res)
        +createProduk(req, res)
        +updateProduk(req, res)
        +deleteProduk(req, res)
    }

    class viewController {
        <<module>>
        +renderHome(req, res)
        +renderProduk(req, res)
        +renderBantuan(req, res)
    }

    class chatController {
        <<module>>
        +kirimPesan(req, res)
    }

    class geminiService {
        <<module>>
        +generateReply(message, history) Promise
        +buildContext() Promise~string~
        +isConfigured() boolean
        -buildContents()
        -buildRequestBody()
        -callGemini(body)
        -attemptOnce(url, body)
        -extractReply(data)
        -errorFromStatus(status, detail)
    }

    class GeminiError {
        +String publicMessage
        +int status
        +String code
    }

    class Error {
        <<built-in>>
    }

    class promptGuard {
        <<module>>
        +String CANARY
        +String REFUSAL_OFF_TOPIC
        +String REFUSAL_INJECTION
        +sanitizeText(value)
        +cleanField(value, max)
        +inspect(message)
        +cleanHistory(history)
    }

    class validator {
        <<module>>
        +validateProduk(body)
        +parseId(value)
    }

    class formatter {
        <<module>>
        +formatRupiah(number)
    }

    class asyncHandler {
        <<function>>
        +asyncHandler(fn)
    }

    class rateLimiter {
        <<middleware factory>>
        -Map hits
        +rateLimiter(options)
    }

    class validateChatInput {
        <<middleware>>
    }

    class chatGuardrail {
        <<middleware>>
    }

    class errorHandler {
        <<middleware>>
    }

    class loggerMiddleware {
        <<middleware>>
    }

    class appConfig {
        <<config>>
        +port
        +shopMetaData
    }

    class geminiConfig {
        <<config>>
        +apiKey
        +model
        +baseUrl
        +timeoutMs
        +maxRetries
        +rateLimit
        +maxMessageLength
        +maxHistoryTurns
    }

    class sequelize {
        <<Sequelize instance>>
        +testConnection()
        +dbConfig
    }

    Error <|-- GeminiError
    Produk ..> sequelize : define()
    ProductModel --> Produk : query via ORM
    apiController --> ProductModel
    apiController ..> validator
    apiController ..> asyncHandler
    viewController --> ProductModel
    viewController ..> validator : parseId
    viewController ..> asyncHandler
    chatController --> geminiService
    chatController ..> asyncHandler
    geminiService --> ProductModel
    geminiService ..> promptGuard
    geminiService ..> formatter
    geminiService ..> geminiConfig
    geminiService ..> appConfig
    geminiService ..> GeminiError : throws
    chatController ..> GeminiError : catches
    validateChatInput ..> promptGuard : sanitizeText
    validateChatInput ..> geminiConfig
    chatGuardrail ..> promptGuard : inspect, cleanHistory
    rateLimiter ..> geminiConfig : rateLimit
```

> `sequelize` hanya dipakai oleh `models/produk.js` dan `utils/setupDb.js`; controller dan service tidak pernah menyentuh koneksi database langsung.

---

## 1.2 Object Diagram

```mermaid
classDiagram
    direction LR

    class p1["p1 : Produk"] {
        id = 1
        name = "List C1 / Bambu"
        price = 25000
        category = "List Gypsum"
        spec = "Panjang 4m, motif bambu klasik"
    }
    class p2["p2 : Produk"] {
        id = 2
        name = "Board Gypsum Elephant 9mm"
        price = 65000
        category = "Board Gypsum"
        spec = "Ketebalan 9mm, tahan lendut"
    }
    class req["req : ChatInput"] {
        message = "Apa saja produk yang tersedia?"
        history = []
    }
    class hasil["hasil : GuardrailResult"] {
        blocked = false
    }
    class ctx["ctx : DATA_TOKO"] {
        Nama toko = "Toko Seni Gypsum"
        Jam operasional = "Senin - Sabtu, 08.00 - 16.00"
        Jumlah produk = 5
    }
    class res["res : Reply"] {
        source = "gemini"
        reply = "Berikut produk yang tersedia..."
    }

    req --> hasil : diperiksa chatGuardrail
    hasil --> ctx : lolos, buildContext()
    p1 --> ctx : baris produk
    p2 --> ctx : baris produk
    ctx --> res : dikirim ke Gemini
```

Snapshot satu kejadian: pengunjung bertanya "Apa saja produk yang tersedia?" dengan data awal dari `config/seedProduk.js` (p3 sampai p5 tidak digambar agar ringkas). Mermaid tidak punya tipe object diagram native, jadi objek ditulis sebagai kotak `nama : Kelas` lewat classDiagram.

---

## 1.3 Component Diagram

```mermaid
flowchart LR
    subgraph FE["Frontend (EJS + JS di browser)"]
        P1["Halaman Beranda"]
        P2["Halaman Kelola Produk"]
        P3["Halaman Bantuan / Chat"]
    end

    subgraph BE["Backend Express"]
        VR["View Router"]
        AR["API Router /api"]
        CR["Chat Router /api/chat"]
        VC["View Controller"]
        AC["API Controller"]
        CC["Chat Controller"]
        GS["Gemini Service"]
        PM["Product Model (ORM)"]
        GD["Guardrail (promptGuard)"]
        EH["Error Handler"]
        LG["Logger"]
    end

    DBC[("MySQL")]
    EXT{{"Gemini API"}}

    P1 -- "GET /" --> VR
    P2 -- "GET /produk" --> VR
    P3 -- "GET /bantuan" --> VR
    P2 -- "REST JSON" --> AR
    P3 -- "POST JSON" --> CR
    VR --> VC
    AR --> AC
    CR --> GD
    GD --> CC
    VC --> PM
    AC --> PM
    CC --> GS
    GS --> PM
    GS -- "HTTPS + x-goog-api-key" --> EXT
    PM -- "SQL via Sequelize" --> DBC
    LG -. "semua request" .-> VR
    EH -. "semua error" .-> AR
```

---

## 1.4 Deployment Diagram

```mermaid
flowchart LR
    subgraph USER["Perangkat Pengguna"]
        BR["Web Browser<br/>(HTML + CSS + JS)"]
    end

    subgraph HOST["Server Lokal / Hosting"]
        subgraph NODE["Node.js Runtime (port 5173)"]
            APP["Express App (app.js)"]
        end
        subgraph SQL["MySQL Server (port 3306)"]
            DBX[("senigypsum.produk")]
        end
        ENV[".env<br/>(DB_*, GEMINI_API_KEY)"]
    end

    subgraph CLOUD["Google Cloud"]
        API{{"Gemini API<br/>generativelanguage.googleapis.com"}}
    end

    BR -- "HTTP :5173" --> APP
    APP -- "TCP via mysql2 / Sequelize" --> DBX
    APP -- "HTTPS (x-goog-api-key)" --> API
    ENV -. "dibaca dotenv" .-> APP
```

---

## Tambahan (Opsional)

Diagram tambahan di luar daftar wajib (opsional, boleh dihapus jika tidak diminta).

### Package Diagram

```mermaid
flowchart TB
    subgraph CLIENT["Browser (Frontend)"]
        V1["index.ejs (Beranda)"]
        V2["produk.ejs (CRUD, fetch /api/produk)"]
        V3["bantuan.ejs + chat-fab (Chat AI, fetch /api/chat)"]
    end

    subgraph SERVER["Express Server (app.js)"]
        subgraph MW["middlewares/"]
            M1[logger]
            M2[rateLimiter]
            M3[validateChatInput]
            M4[chatGuardrail]
            M5[errorHandler]
        end
        subgraph RT["routes/"]
            R1[viewRoutes]
            R2[apiRoutes]
            R3[chatRoutes]
        end
        subgraph CT["controllers/"]
            C1[viewController]
            C2[apiController]
            C3[chatController]
        end
        subgraph SV["services/"]
            S1[geminiService]
        end
        subgraph MD["models/"]
            D1[productModel]
            D2["produk (Sequelize Model)"]
        end
        subgraph UT["utils/"]
            U1[validator]
            U2[promptGuard]
            U3[formatter]
            U4[asyncHandler]
            U5[setupDb]
        end
        subgraph CF["config/"]
            F1[appConfig]
            F2[database]
            F3[gemini]
            F4[seedProduk]
        end
    end

    DB[("MySQL<br/>db: senigypsum")]
    GEM{{"Google Gemini API"}}

    CLIENT --> RT
    RT --> MW
    RT --> CT
    CT --> SV
    CT --> MD
    CT --> UT
    SV --> MD
    SV --> UT
    SV --> CF
    MD --> CF
    MW --> UT
    MW --> CF
    UT --> CF
    MD --> DB
    SV --> GEM
```

### ERD / Skema Database

```mermaid
erDiagram
    PRODUK {
        INT_UNSIGNED id PK "AUTO_INCREMENT"
        VARCHAR_100 name "NOT NULL"
        INT_UNSIGNED price "NOT NULL, 0 - 1.000.000.000"
        VARCHAR_50 category "NOT NULL"
        VARCHAR_255 spec "NOT NULL, default ''"
        TIMESTAMP created_at "DEFAULT CURRENT_TIMESTAMP"
        TIMESTAMP updated_at "ON UPDATE CURRENT_TIMESTAMP"
    }
```

Hanya ada **satu tabel** (`produk`), tanpa relasi antar tabel. Data toko (nama, alamat, jam buka, biaya pemasangan) disimpan di `config/appConfig.js`, bukan di database.

### Struktur Folder

```
PAW-Project-SeniGypsum/
├── app.js                  # entry point + registrasi middleware & routes
├── config/                 # appConfig, database (Sequelize), gemini, schema.sql, seedProduk
├── controllers/            # apiController, viewController, chatController
├── middlewares/            # logger, rateLimiter, validateChatInput, chatGuardrail, errorHandler
├── models/                 # produk.js (definisi tabel), productModel.js (operasi CRUD)
├── routes/                 # viewRoutes, apiRoutes, chatRoutes
├── services/               # geminiService
├── utils/                  # validator, promptGuard, formatter, asyncHandler, setupDb
├── views/                  # index, produk, bantuan (+ partials)
├── tests/                  # unit, integration, chat.test.js
├── tugas/                  # week11–13
└── uml/                    # diagram (folder ini)
```
