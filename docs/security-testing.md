# Security Testing

## AC: Brotherhood Manager

The application uses several security measures to protect
user accounts and their data

## Passwords

- Passwords are hashed using bcryptjs
- Passwords are not stored as plain text
- Passwords must contain at least 8 characters
- Incorrect login details are rejected

## User sessions

- Users must log in to access the Brotherhood and Missions pages
- Users can log out to end their session
- Users cannot access their recruits after logging out

## Database security

- SQL queries use parameters for user input
- Each assassin belongs to a specific user account
- Users cannot access or manage another user's assassins
- Mission assignments are checked against the logged-in user

## Input validation

- Registration requires a username, email and password
- Duplicate usernames and emails are rejected
- Assassin names cannot be empty or longer than 40 characters
- User entered assassin names are displayed as text instead of HTML

## Security tests

Test 1: Try log in with an incorrect password
Result: Login doesn't work. Message display: Incorrect username or password

Test 2: Try accessing the Brotherhood page after logging out
Result: User was redirected to login and could not access the Brotherhood page

Test 3: Register an account using an existing username
Result: Unable to make account. Message: Username or email already exists

Test 4: Create two accounts and check that their recruits are separate
Result: Both accounts had different members existing separately, without intersecting

Test 5: Try recruiting an assassin without entering a name
Result: Unable, shows message box: Please fill out this field

Test 6: Try accessing user data through the API after logging out
Result: Access was denied. Message: Please log in

## Limitations

The application currently uses in-memory sessions;
Sessions are lost when the server restarts;
The application is currently running locally using HTTP;
HTTPS would be required if the application was deployed publicly;
The application does not currently include CSRF protection;
Additional security measures would be needed before;
deploying the application publicly;