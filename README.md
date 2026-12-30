# 💰 Budget Tracker App

A personal finance desktop application for Windows that helps users track income, expenses, and savings, with private accounts so each person's financial data stays their own.

---

## 📌 Overview

The **Budget Tracker App** lets users manage their monthly finances in one centralized dashboard. Each user creates an account with a username and password, and only ever sees their own income, expenses, and savings.

The app runs as a **standalone Windows desktop program**. It packages a **C# ASP.NET Core backend** and a **React + TypeScript frontend** into a single `BudgetTracker.exe`, with data stored locally in a **SQLite database**. Nothing needs to be installed to use it: no .NET, no database server, no internet connection.

> The original web version (PostgreSQL backend) lives on the [`main`](../../tree/main) branch. This desktop version lives on the [`desktop`](../../tree/desktop) branch.

---

# 🛠️ Tech Stack

## Backend
- C# / .NET 9
- ASP.NET Core Web API
- Dapper ORM
- Cookie authentication with salted PBKDF2 password hashing

## Frontend
- React 18 + TypeScript
- React Router
- Tailwind CSS
- Vite

## Desktop
- Photino.NET (native window around the React frontend)
- Self-contained, single-folder Windows build

## Database
- SQLite (one local file per Windows user)

## Development Tools
- JetBrains Rider
- JetBrains DataGrip
- VS Code
- Figma

---

# ✨ Features

- 🔐 Username login and new-user accounts
- 👥 Multiple users on one computer, each with private data
- 📅 Month-by-month budget: a plan that fills in each month, and what really happened next to it
- 📊 Overview with a safe-to-spend amount and charts
- 💵 Income recorded paycheck by paycheck, plus one-time income
- 💳 Recurring bills with due dates and mark as paid, plus one-time expenses
- 💰 Savings goals with deposits and withdrawals
- 🧾 Bills matched to the paycheck that covers them
- ➡️ Optional carryover of last month's leftover money
- 💾 Weekly backups to a folder you choose, with restore
- 🔑 Password change and one-time recovery codes
- 🖥️ Runs offline as a native Windows app
- 🗄️ Local SQLite storage, created automatically on first launch

---

# 🔒 Security

Because this app holds real financial information, accounts are protected with:

- **Hashed passwords**: only a salted PBKDF2 hash is stored, never the password itself
- **Private data per user**: every database query is filtered by the logged-in user's id
- **Secure session cookie**: `HttpOnly` and `SameSite=Strict`, and it ends when the app closes
- **Local-only server**: the built-in API listens on `127.0.0.1`, so other computers cannot connect
- **One-time recovery codes**: only a hash is stored, and using a code replaces it
- **Clear login errors**: a wrong username and a wrong password get the same message, so the form doesn't reveal which usernames exist

**Known limitations**
- There is no email reset. A forgotten password can only be replaced with your recovery code, so keep the code somewhere safe
- The SQLite file and its backups are not encrypted, so anyone who can open those files can read them
- Backups include every account on the computer, so restoring one rolls all of them back

---

# 📚 What I Learned

This project helped strengthen my understanding of full-stack application development and database integration. Key areas of growth included:

- Building and structuring a RESTful Web API using C#
- Using **Dapper** for lightweight and efficient database operations
- Moving from PostgreSQL to SQLite and migrating an existing schema safely
- Implementing authentication: password hashing, cookies, and `[Authorize]`
- Scoping data to individual users so accounts can't see each other's records
- Packaging a web frontend and API into a self-contained desktop app
- Improving my React and TypeScript development skills
- Using Git branches to keep the web and desktop versions separate

---

# 🧱 Application Architecture

```text
BudgetTracker.exe
│
├── Photino Window  ──────►  React + TypeScript UI (wwwroot)
│                                     │
│                                     ▼  fetch /api/...  (auth cookie)
├── ASP.NET Core Web API  (127.0.0.1, random free port)
│        │
│        ▼
│    Dapper ORM
│        │
│        ▼
└── SQLite  ──►  %LOCALAPPDATA%\BudgetTracker\budget.db
```

---

# 🚀 Getting Started

## Just want to use it?

1. Download `BudgetTracker.zip`
2. Unzip it anywhere
3. Open `BudgetTracker.exe`
4. Click **Create an account**, choose a username and password, and start budgeting

Your data is saved to `%LOCALAPPDATA%\BudgetTracker\budget.db` on your own computer. It is never stored inside the app folder, so sharing the zip never shares your data.

## Prerequisites (to build from source)

- [.NET 9 SDK](https://dotnet.microsoft.com/download)
- [Node.js & npm](https://nodejs.org/)
- Windows 10 or 11
- JetBrains Rider or VS Code

---

# ⚙️ Installation

## Clone the Repository

```bash
git clone https://github.com/BobcatStew0001/Monthly-Budget-App.git
cd Monthly-Budget-App
git checkout desktop
```

## Build the Desktop App

Double-click `BudgetApp/build-app.cmd`, or run:

```bash
cd BudgetApp
build-app.cmd
```

The script will:
1. Build the React pages into `wwwroot`
2. Publish a self-contained `BudgetTracker.exe`
3. Zip it up for sharing

Output:
- App: `BudgetApp/publish/BudgetTracker/BudgetTracker.exe`
- Shareable zip: `BudgetApp/publish/BudgetTracker.zip`

## Development Mode (live frontend reload)

Run the API and the frontend dev server in two terminals:

```bash
# Terminal 1: API only, on http://127.0.0.1:5000
cd BudgetApp
dotnet run -- --dev
```

```bash
# Terminal 2: React dev server (proxies /api to port 5000)
cd BudgetApp/Budget_App_Frontend
npm install
npm run dev
```

---

# 🗄️ Database

No setup is required. On first launch the app creates the SQLite file and its tables.

| Tables | What they hold |
|---|---|
| `users` | Accounts |
| `incomes`, `expenses`, `savings` | The monthly plan |
| `bills`, `paychecks`, `deposits` | What really happened |
| `months`, `month_targets` | Which months are filled in, and each month's own copy of the plan |
| `carryovers` | Leftover money brought into a month |

Past months are filled in once and never change, so editing the plan can't rewrite history. The current and later months follow the plan, except for bills already marked paid.

- **Location:** `%LOCALAPPDATA%\BudgetTracker\budget.db`
- **Upgrades:** databases from earlier versions are updated automatically on launch, after a copy is saved as `budget-before-v2.db` in the same folder
- **Backups:** saved to the folder chosen in Settings, which is remembered in `backup-settings.json`
- **Existing entries:** the first account created on a computer takes over any entries saved before logins existed
- **Startup errors:** written to `%LOCALAPPDATA%\BudgetTracker\error.log`

---

# 📷 Planned Improvements

- Export financial reports
- Notification system for recurring transactions
- Optional database encryption
- Debt payoff tracking
- Import from a bank CSV file

---

# 📁 Repository Structure

```text
Monthly-Budget-App/
│
├── BudgetApp/
│   ├── Program.cs              # Starts the API and opens the desktop window
│   ├── build-app.cmd           # Builds the .exe and shareable zip
│   │
│   ├── Budget_App_Backend/
│   │   ├── Controllers/        # Plan, monthly, account and backup APIs
│   │   ├── Data/               # SQLite location and schema
│   │   ├── Models/
│   │   ├── Repositories/       # Dapper queries, scoped per user
│   │   └── Services/           # Month and schedule logic, totals, backups
│   │
│   ├── Budget_App_Frontend/
│   │   └── src/
│   │       ├── app/pages/      # Login, Overview, Income, Expenses, Savings, Settings
│   │       ├── app/components/
│   │       ├── hooks/          # Selected month, loading data
│   │       ├── services/       # API calls
│   │       ├── utils/          # Dates, money, categories
│   │       └── types/
│   │
│   └── wwwroot/                # Built React files served by the app
│
├── BudgetApp.sln
└── README.md
```

---

# 👨‍💻 Author

**Zach Brown**

Software Developer in Training focused on backend development, databases, and modern web applications.
