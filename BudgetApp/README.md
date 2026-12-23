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
- 📊 Monthly Financial Overview Dashboard
- 💵 Income Tracking
- 💳 Expense Tracking
- 💰 Savings Monitoring
- 🔄 Add & Remove Recurring Transactions
- 🖥️ Runs offline as a native Windows app
- 🗄️ Local SQLite storage, created automatically on first launch

---

# 🔒 Security

Because this app holds real financial information, accounts are protected with:

- **Hashed passwords**: only a salted PBKDF2 hash is stored, never the password itself
- **Private data per user**: every database query is filtered by the logged-in user's id
- **Secure session cookie**: `HttpOnly` and `SameSite=Strict`, and it ends when the app closes
- **Local-only server**: the built-in API listens on `127.0.0.1`, so other computers cannot connect
- **Clear login errors**: a wrong username and a wrong password get the same message, so the form doesn't reveal which usernames exist

**Known limitations**
- There is no password reset (accounts have no email address), so keep your password somewhere safe
- The SQLite file itself is not encrypted, so anyone with access to your Windows account can open it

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

No setup is required. On first launch the app creates the SQLite file and its tables (`users`, `incomes`, `expenses`, `savings`).

- **Location:** `%LOCALAPPDATA%\BudgetTracker\budget.db`
- **Upgrades:** databases from earlier versions are updated automatically on launch
- **Existing entries:** the first account created on a computer takes over any entries saved before logins existed
- **Startup errors:** written to `%LOCALAPPDATA%\BudgetTracker\error.log`

---

# 📷 Planned Improvements

- Budget goal tracking
- Financial charts & analytics
- Export financial reports
- Notification system for recurring transactions
- Dark mode support
- Optional database encryption
- Password change and account recovery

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
│   │   ├── Controllers/        # Auth, Income, Expense, Saving, Budget APIs
│   │   ├── Data/               # SQLite location and schema
│   │   ├── Models/
│   │   └── Repositories/       # Dapper queries, scoped per user
│   │
│   ├── Budget_App_Frontend/
│   │   └── src/
│   │       ├── app/pages/      # Login, Overview, Income, Expenses, Savings
│   │       ├── app/components/
│   │       ├── services/       # API calls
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
