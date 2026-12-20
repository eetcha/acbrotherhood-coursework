# AC Brotherhood

Web Application Development Coursework

Jekaterina Velkina, 88353, 4402BDA

## About

For this coursework I made a web application based on the brotherhood management part of Assassin's Creed Brotherhood.

The user can recruit assassins, send them on missions, manage resources and view mission results. Each user has a separate account with their own brotherhood and progress.

## Technologies

- HTML, CSS and JavaScript
- Node.js and Express
- SQLite
- Perforce

## How to run

Node.js is required. The project was tested with Node.js v24.16.0 on Windows.

Download and unpack the repository. Open CMD in the main project folder and run:

    cd backend
    npm ci --ignore-scripts
    node server.js

Then open:

http://localhost:3000

Keep CMD open while using the application.

The `--ignore-scripts` option is used because of an installation issue with better-sqlite3 on Windows.

## Project structure

- `frontend` - HTML pages, CSS, JavaScript and assets
- `backend` - server, API and database logic
- `docs` - project documentation and development history
- `scripts` - scripts used during development

## Development history

I originally used Perforce for version control throughout the development. The project was later uploaded to GitHub for submission.

[Perforce history](docs/perforce_history.txt) contains the original changelists, dates, times, descriptions and lists of changed files.

[Project documentation](docs/project.md)