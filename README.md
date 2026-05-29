# PDF Splitter

PDF Splitter is a local-first document processing workspace for splitting PDF files and exporting selected page ranges as either lossless PDF files or editable DOCX documents.

## Overview

This project provides a modern web interface and a FastAPI backend for handling PDF workflows on your local machine. Users can upload a PDF once, keep an active session, choose a page range, and generate output files without repeatedly uploading the same source document.

## Features

- Upload a PDF and keep it in a temporary local session
- Split any page range into a lossless PDF export
- Convert selected PDF pages into editable DOCX output
- Use `pdf2docx` as the primary DOCX conversion engine
- Fall back to LibreOffice when the primary conversion path is unavailable
- Download generated files directly from the app
- Clear sessions and temporary files when starting over

## Tech Stack

### Frontend

- React
- Vite
- Tailwind CSS
- Axios

### Backend

- FastAPI
- Uvicorn
- PyMuPDF
- pdf2docx
- python-docx

## Project Structure

```text
.
|-- backend/
|   |-- app/
|   |-- requirements.txt
|   `-- .env.example
|-- frontend/
|   |-- src/
|   |-- package.json
|   `-- .env.example
|-- package.json
`-- .gitignore
```

## How It Works

1. The user uploads a PDF through the frontend.
2. The backend stores the file in a temporary session.
3. The app reads the total page count and exposes available export capabilities.
4. The user selects a page range and export mode.
5. The backend generates either:
   - a lossless split PDF, or
   - an editable DOCX using `pdf2docx`, with LibreOffice fallback when configured.
6. The generated file becomes available for download from the session history.

## Requirements

Before running the project, make sure you have:

- Node.js 18 or later
- npm
- Python 3.11 or later
- pip

Optional for better DOCX support:

- LibreOffice installed locally

## Environment Setup

### Backend

Copy the example environment file:

```bash
copy backend\.env.example backend\.env
```

### Frontend

Copy the frontend example environment file:

```bash
copy frontend\.env.example frontend\.env
```

By default, the frontend points to:

```text
http://127.0.0.1:8000/api/v1
```

## Installation

Install both frontend and backend dependencies from the project root:

```bash
npm run install:all
```

You can also install them separately:

```bash
npm run install:frontend
npm run install:backend
```

## Run In Development

Start the frontend and backend together from the project root:

```bash
npm run dev
```

This starts:

- Frontend: `http://127.0.0.1:5173`
- Backend: `http://127.0.0.1:8000`
- API docs: `http://127.0.0.1:8000/docs`

## Run In Production Preview

Use the following command from the project root:

```bash
npm run start
```

This runs:

- Frontend preview: `http://127.0.0.1:4173`
- Backend: `http://127.0.0.1:8000`

## API Highlights

Main backend endpoints:

- `GET /api/v1/documents/capabilities`
- `POST /api/v1/documents/upload`
- `GET /api/v1/documents/{session_id}`
- `POST /api/v1/documents/{session_id}/split`
- `GET /api/v1/downloads/{session_id}/{file_id}`
- `DELETE /api/v1/documents/{session_id}`

## Notes

- Generated session files are stored locally under `backend/storage/`
- Session and workspace data are temporary runtime artifacts
- DOCX export availability depends on installed conversion tools
- LibreOffice fallback can be configured through backend environment variables

## Repository

GitHub repository:

[NishidhJasani1605/PDF-Splitter](https://github.com/NishidhJasani1605/PDF-Splitter)
