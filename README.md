# 💰 Expense Tracker — MERN Stack Application

A full-featured personal finance management application built with the MERN stack (MongoDB, Express, React, Node.js). Track your income and expenses, manage budgets, visualise spending trends, and generate detailed financial reports — all with a clean, responsive UI and dark mode support.

---

## ✨ Features

- 🔐 **Authentication** — Secure JWT-based register/login with httpOnly cookie support
- ✉️ **Account recovery** — One-time email password-reset links (SMTP configuration required)
- 📊 **Dashboard** — At-a-glance financial summary: balance, monthly income, expenses, and savings
- 💸 **Transaction Management** — Create, edit, delete, and filter income & expense transactions
- 🗂️ **Category Tracking** — Organise transactions by category with visual breakdowns
- 📅 **Budget Management** — Set monthly budgets per category and track real-time spending vs. limit
- 📈 **Reports** — Monthly, yearly, and category-based financial reports with chart data
- 🌙 **Dark Mode** — Full dark/light theme toggle
- 💱 **Multi-Currency** — Configurable display currency per user profile
- 🔍 **Search & Filter** — Filter transactions by type, category, date range, and keyword
- 📄 **Pagination** — Efficient paginated transaction lists
- 📱 **Responsive Design** — Mobile-first layout that works on all screen sizes

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| React 19 | UI library |
| Vite | Build tool & dev server |
| React Router v7 | Client-side routing |
| Tailwind CSS v4 | Utility-first styling |
| Recharts | Charts & data visualisations |
| React Hot Toast | Toast notifications |
| Axios | HTTP client |

### Backend
| Technology | Purpose |
|---|---|
| Node.js | Runtime |
| Express.js | Web framework |
| MongoDB Atlas | Cloud database |
| Mongoose | ODM for MongoDB |
| JWT (jsonwebtoken) | Authentication tokens |
| bcryptjs | Password hashing |
| Helmet | HTTP security headers |
| CORS | Cross-origin resource sharing |
| express-rate-limit | API rate limiting |
| express-validator | Input validation |

---

## 📁 Project Structure

```
Expense Tracker/
├── client/                   # React frontend (Vite)
│   ├── public/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   │   ├── ui/           # Base components (Button, Input, Modal, …)
│   │   │   └── layout/       # Navbar, Sidebar, Layout wrapper
│   │   ├── context/          # AuthContext, ThemeContext, CurrencyContext
│   │   ├── pages/            # Dashboard, transactions, budgets, reports, settings, auth
│   │   ├── services/         # API call functions (api.js)
│   │   ├── hooks/            # Custom React hooks
│   │   ├── utils/            # Helpers (formatters, constants)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── tailwind.config.js
│   └── package.json
│
├── server/                   # Express backend
│   ├── config/
│   │   └── db.js             # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── transactionController.js
│   │   ├── dashboardController.js
│   │   ├── budgetController.js
│   │   ├── reportController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.js           # JWT cookie verification
│   │   ├── originGuard.js    # Checks write-request origin
│   │   └── errorHandler.js   # Central error handler
│   ├── models/
│   │   ├── User.js
│   │   ├── Transaction.js
│   │   └── Budget.js
│   ├── routes/               # authRoutes, transactionRoutes, dashboardRoutes, etc.
│   ├── utils/
│   │   ├── dateRange.js
│   │   └── generateToken.js
│   ├── tests/                # Unit tests for date ranges and origin checks
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 22+** — [Download](https://nodejs.org/)
- **MongoDB Atlas account** — [Free signup](https://www.mongodb.com/atlas)
- **Git**

### Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd "Expense Tracker"

# 2. Install backend dependencies
cd server
npm install

# 3. Install frontend dependencies
cd ../client
npm install
```

### Environment Configuration

#### Backend — `server/.env`

Copy the example file to `server/.env` and edit it locally. Never paste your connection string, database password, or JWT secret into chat, screenshots, issue trackers, or source files:

```powershell
Copy-Item server\.env.example server\.env
```

| Variable | Description | Default |
|---|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string | *(required)* |
| `PORT` | Port the Express server listens on | `5000` |
| `JWT_SECRET` | Random secret for signing JWTs | *(required)* |
| `CLIENT_URL` | URL of the frontend (for CORS) | `http://localhost:5173` |
| `NODE_ENV` | Environment mode | `development` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email provider settings required for password-reset email | *(optional until reset is used)* |

**Generate and save `JWT_SECRET` locally without printing it:**
```powershell
$bytes = New-Object byte[] 64
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$secret = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
$path = 'server\.env'
$content = [System.IO.File]::ReadAllText($path)
$content = [System.Text.RegularExpressions.Regex]::Replace($content, '(?m)^JWT_SECRET=.*$', "JWT_SECRET=$secret")
[System.IO.File]::WriteAllText($path, $content, (New-Object System.Text.UTF8Encoding -ArgumentList $false))
Remove-Variable bytes, rng, secret, content, path
```

#### Frontend — `client/.env`

```powershell
Copy-Item client\.env.example client\.env
```

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Base URL of the backend API | `http://localhost:5000/api` |

---

### 🔒 How to Get Your MongoDB Atlas Connection String

1. Create a free account at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a **free M0 cluster** (choose any region)
3. Under **Security → Database Access**, create a database user with a password
4. Under **Security → Network Access**, add your current IP address. Avoid opening access to all IPs unless you understand the risk.
5. Go to your cluster and click **Connect** → **Drivers**
6. Copy the connection string — it looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/<dbname>?retryWrites=true&w=majority
   ```
7. Replace `<password>` with your database user's password; URL-encode special characters in the username and password
8. Replace `<dbname>` with your preferred database name, e.g. `expense-tracker`
9. Paste the final string as `MONGODB_URI` in your local `server/.env`. Use a separate, strong random value for `JWT_SECRET`.

The server intentionally does not start with the example URI or a missing secret. Configure your real local values before starting it; the application does not use a mock database.

Password reset emails require SMTP credentials from an email provider. Set the SMTP variables in `server/.env`; without them, the reset endpoint returns a configuration error rather than logging or exposing a reset token.

---

### Running the App

Open **two** terminal windows:

```bash
# Terminal 1 — Backend
cd server
npm run dev
# Server starts on http://localhost:5000

# Terminal 2 — Frontend
cd client
npm run dev
# App opens on http://localhost:5173
```

---

## 📡 API Documentation

Authentication uses an HTTP-only cookie; keep requests on the configured client origin and do not expose tokens to browser JavaScript. Financial endpoints require a valid session cookie. Browser write requests must use the configured `CLIENT_URL` origin.

### Authentication

| Method | Endpoint | Description | Body |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register a new user | `{ name, email, password }` |
| `POST` | `/api/auth/login` | Login | `{ email, password }` |
| `GET` | `/api/auth/me` | Get current user | — |
| `POST` | `/api/auth/logout` | Logout (clears cookie) | — |
| `POST` | `/api/auth/forgot-password` | Email a one-time reset link (SMTP required) | `{ email }` |
| `POST` | `/api/auth/reset-password` | Reset using the emailed token (30-minute expiry) | `{ token, password }` |

### Transactions

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/transactions` | Get paginated transactions |
| `POST` | `/api/transactions` | Create a transaction |
| `GET` | `/api/transactions/:id` | Get a single transaction |
| `PUT` | `/api/transactions/:id` | Update a transaction |
| `DELETE` | `/api/transactions/:id` | Delete a transaction |

**GET `/api/transactions` query parameters:**

| Param | Type | Description |
|---|---|---|
| `type` | `income` \| `expense` | Filter by type |
| `category` | string | Filter by category |
| `startDate` | ISO date | Filter from date |
| `endDate` | ISO date | Filter to date |
| `sortBy` | `date_desc` \| `date_asc` | Sort order (default: `date_desc`) |
| `page` | number | Page number (default: `1`) |
| `limit` | number | Items per page (default: `10`) |
| `search` | string | Search in description |
| `paymentMethod` | string | Filter by payment method |

The API caps page size at 100. Date-only `endDate` values include the entire date.

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/dashboard/summary` | Overall financial summary (balance, income, expenses, monthly stats) |
| `GET` | `/api/dashboard/analytics` | Chart data: monthly trends, category breakdown, 30-day spending |
| `GET` | `/api/dashboard/recent-transactions` | Last 5 transactions |

### Budgets

| Method | Endpoint | Description | Body |
|---|---|---|---|
| `GET` | `/api/budgets` | All budgets with current spending | — |
| `POST` | `/api/budgets` | Create a budget | `{ category, amount, month, year }` |
| `PUT` | `/api/budgets/:id` | Update a budget | Any of `{ category, amount, month, year }` |
| `DELETE` | `/api/budgets/:id` | Delete a budget | — |

### Reports

| Method | Endpoint | Description | Query |
|---|---|---|---|
| `GET` | `/api/reports/daily` | Daily income vs. expense report | `date=2026-12-04` |
| `GET` | `/api/reports/weekly` | Monday–Sunday week containing the date | `date=2026-12-04` |
| `GET` | `/api/reports/monthly` | Monthly income vs. expense report | `month=11&year=2026` |
| `GET` | `/api/reports/yearly` | Full-year breakdown | `year=2026` |
| `GET` | `/api/reports/category` | Category-level spending for a date range | `startDate=...&endDate=...` |

### Users

| Method | Endpoint | Description | Body |
|---|---|---|---|
| `GET` | `/api/users/profile` | Get user profile | — |
| `PUT` | `/api/users/profile` | Update profile | `{ name, email, currency }` |
| `PUT` | `/api/users/change-password` | Change password | `{ currentPassword, newPassword }` |

---

## 🔒 Security Features

- **Password hashing** with bcrypt (salt rounds = 10)
- **JWT authentication** with 7-day expiry
- **httpOnly cookies** to prevent XSS token theft
- **Helmet.js** sets secure HTTP headers
- **CORS** restricted to `CLIENT_URL`
- **Rate limiting** via `express-rate-limit`
- **Input validation** with `express-validator` on all write endpoints
- **User-scoped queries** — every DB query is filtered by `userId` from the JWT
- **Environment variables** for all secrets (never committed to version control)

---

## 🎨 Screenshots

> Add screenshots here — e.g. Dashboard, Transactions page, Budget tracker, Reports.

```
📸 Coming soon — drag and drop your screenshots into this section.
```

---

## 📝 License

MIT © 2026

---

> Built with ❤️ using the MERN stack.
