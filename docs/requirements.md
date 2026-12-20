# AC: Brotherhood Manager Requirements

## Project goal

AC: Brotherhood Manager is a web application where users can make an account,
recruit assassins, send them on missions and check their progress

The project is inspired by Assassin's Creed Brotherhood and is made for
the Web Applications coursework

## Functional requirements

### User accounts

- Users can register a new account
- Users can log in and log out
- Users must be logged in to open the Brotherhood and Missions pages
- Each user has their own assassins and mission progress

### Brotherhood

- Users can recruit new assassins
- Each assassin has a name, level, experience and status
- Users only see assassins from their own account
- Assassin data is saved in the database

### Missions

- Users can see available missions
- Each mission has a title, location, difficulty and XP reward
- Users can assign an available assassin to a mission
- An assassin cannot be sent to another mission while busy
- Users can complete active missions
- Completing a mission gives XP to the assassin
- Assassin level increases when enough XP is earned
- Completed missions are saved in mission history

### External API

- Mission locations use an external geographical API
- API requests are made through the back-end
- Users can view information about the mission city
- Location information shows country, latitude and longitude

## Non-functional requirements

### Responsive design

- The website should work on desktop, tablet and mobile
- Forms and buttons should fit smaller screens
- Text and navigation should stay readable

### Security

- Passwords should not be stored as plain text
- Passwords are hashed before being saved
- SQL queries use parameters for user input
- Users should not be able to access another user's assassins
- Protected pages require login
- User input should be checked before saving

### UI and UX

- Navigation should stay the same between pages
- Forms should have clear labels
- Buttons should be easy to understand
- Mission and assassin information should be easy to read
- Users should get a message when something goes wrong

### SEO

- The homepage should have a clear page title
- The homepage should have a meta description
- HTML should use headings and semantic elements
- Public pages should be readable by search engines

### Database

- User accounts are saved in a database
- Assassins are linked to the user who recruited them
- Missions are saved in the database
- Mission assignments and completed missions are saved in the database

## Technologies

- HTML for page structure
- CSS for styling and responsive design
- JavaScript for dynamic content
- Node.js and Express for the back-end
- SQLite for the database
- bcryptjs for password hashing
- express-session for login sessions
- Open-Meteo Geocoding API for mission locations