# AC: Brotherhood Manager Database Structure

## Overview

The application uses SQLite for storing users, assassins, missions and mission assignments
There are four main tables:
- users
- assassins
- missions
- assignments

## users

Stres registered user accounts
Fields:
- id - user ID
- username - account username
- email - user email
- password_hash - hashed password
Username and email must be unique

## assassins

Stores assassins recruited by users
Fields:
- id - assassin ID
- name - assassin name
- level - current level
- experience - current XP
- status - current status
- user_id - user who owns the assassin
The user_id connects the assassin to the users table

## missions

Stores available missions
Fields:
- id - mission ID
- title - mission title
- location - mission city
- difficulty - mission difficulty
- reward - XP reward

## assignments

Stores missions assigned to assassins
Fields:
- id - assignment ID
- assassin_id - assigned assassin
- mission_id - selected mission
- status - assignment status
The assassin_id connects to the assassins table
The mission_id connects to the missions table

## Relationships

users
|
| one user can have many assassins
|
assassins
|
| one assassin can have many mission assignments
|
assignments
|
| each assignment uses one mission
|
missions

## Example

User recruits Claudia Auditore
Claudia is stored in the assassins table and connected to the user using user_id
If Claudia is sent on a mission, a new record is created in assignments
The assignment connects Claudia to the selected mission using assassin_id and mission_id