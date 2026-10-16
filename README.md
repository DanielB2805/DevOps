# DevOps

This repository contains the DevOps application frontend and backend.

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- npm (included with Node.js)

## Installation

Clone the repository and install the dependencies for both applications:

```bash
git clone <repository-url>
cd DevOps

cd backend
npm ci

cd ../frontend
npm ci
```

## Start the application

Start the backend in one terminal:

```bash
cd backend
npm run dev
```

The backend is available at <http://localhost:3000>. Its health-check endpoint is <http://localhost:3000/health>.

Start the frontend in a second terminal:

```bash
cd frontend
npm run dev
```

Open the URL printed by Vite, normally <http://localhost:5173>.

## Production build

Create a production build of the frontend with:

```bash
cd frontend
npm run build
```

To serve the built frontend locally, run:

```bash
npm run preview
```
