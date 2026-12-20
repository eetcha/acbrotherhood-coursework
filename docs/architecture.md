# AC: Brotherhood Manager Architecture

## Overview

The application uses a simple front-end and back-end structure
The user opens the website in a browser
The browser communicates with the Express server
The server works with the SQLite database and the external API

## Architecture

Browser
|
| HTTP requests
|
v
Node.js + Express server
|
|--------------------|
|                    |
v                    v
SQLite database      Open-Meteo API

## Front-end

The front-end is stored in the frontend folder
It contains:
- HTML pages for Home, Brotherhood, Missions, Login and Register
- CSS for the website design and responsive layout
- JavaScript for loading assassins, missions and other data from the server
The browser sends requests to the back-end when the user registers,
logs in, recruits an assassin or uses the mission system

## Back-end

The back-end uses Node.js and Express
The server handles:
- Registration and login
- User sessions
- Assassin recruitment
- Mission assignments
- Mission completion
- XP and levels
- Database requests
- Requests to the external location API
The main server file is server.js

## Database

SQLite is used to store application data
The database contains tables for:
- Users
- Assassins
- Missions
- Mission assignments
Each assassin is connected to the user who recruited them

## External API

The server uses the Open-Meteo Geocoding API
It is used to get information about mission cities such as Florence,
Venice and Rome
The browser does not contact the external API directly
The request first goes to the Express server

## Sessions

express-session is used to remember which user is logged in
The server checks the session before allowing access to the Brotherhood
and Missions pages
Users can log out to end their session