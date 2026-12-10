# Main screens
## Authentication page
Sign Up
Fields: Name, email, phone number, username and password
After signing up, continue to preferences
## Log In
Enter username and password. A wrong pair shows one generic error. Logging in lands on discover, or on preferences if none are saved yet
## Accounts
Accounts are kept in this browser only (demo-grade, password stored as a salted hash). Preferences, accept/reject decisions and the matches badge count are saved per account, so a second account starts fresh. The navbar is hidden on sign up, log in and preferences; logged-out visitors are sent to log in or sign up
## Preferences
Preferences are required before discover; "Edit preferences" in the navbar reopens the wizard (skips the welcome page, has Cancel). Preferences will start with a page stating “Let’s set up your account”, there will be an arrow in the bottom right to continue.
- After continuing, display Question 1: “What’s your budget?”, the response should have a slider where users can pick a min and max. Users can continue to the next page after a validated response.
- Question 2 is displayed “Where are you looking to live?" Search for city, then add radius (this city only, 10, 25 or 50 mi). Radius uses listing coordinates (falls back to the community's); when coordinates are missing, it matches on city name. Previous and next arrows in bottom
- Question 3: What type of house are you looking for? Options come from the home types present in the data (currently Detached, Townhome, Villa); select all that apply
- Question 4: How many bedrooms? Allow range, Previous and next arrows in bottom
- Question 5: How many baths? Allow range, Previous and next arrows in bottom
- Question 6: How many square feet? use slider again for a range
- Question 7: Acreage? use slider again for a range *Condition question only if they selected a home type that allows for a yard (Detached, Duplex, Townhome)*. Acreage is derived from the listing's lot size (sqft ÷ 43,560); homes with no lot size are never excluded
- Question 8: “Which of the following are you looking for?” Select all that apply with answer choices: Ready to move in, Under construction, To-be built plans
- Last Question: “Please list any additional needs or wants” (open ended text box here) Previous and next arrows in bottom
- Final screen is “Here’s what we got” and a summary of all their responses, they can go next or previous to edit them. After confirming/ going next, go to discover/default page
## Default Page - Discover
- Nav bar: should display buttons for discover page and matched page, needs to persist across pages other than preferences, authentication
- The Discover page has a card with a large image of the home, surfaced from the data schema. First header has the name of the home. Second header has address information. Third smaller header has bubbles with bed and bath count, then sqft/acreage. Data: Next field has result of user-specific preferences and home info fed into llm (“Why this is a great home for you:”)
- Underneath will be two buttons (Accept, Reject). A card-shuffle animation should play, swiping the rejected card to the left, while the card accepted should go to the right, and populate a notification badge next to the matched tab (amount += 1), when the matched tab is viewed, the button should go away.
## Matched Page - Matches
- The matched page will display a grid of the homes that matched based on your preferences, where you are able to scroll through and click into a home and enlarge the card for more information if needed.
- When you go into one of the cards, you will get similar information to the default page’s display cards (name, location/address, highlights, square footage, relevant links)
## Settings / Profile Information
- Button for settings should be top right within navbar, accessible on every page except the settings page itself
- This is where you can see relevant identifier
## Builders (unlisted)
- Reachable only at `#/builders` (not in the navbar), open to anyone, logged in or not
- Homes grouped by builder, each with how many accounts accepted it; each builder shows people matched and homes with matches. Builders with no listings are hidden
- A match is any accept ever made, including homes that have since dropped out of that person's ranked list
- Counts come from this browser's accounts only, so they are per browser until a backend exists. Never shows who matched
