# Main screens
## Authentication page
Sign Up
Fields: Name, email, phone number, username and password
After signing up, continue to preferences
## Log In
Enter username and password
## Preferences
Preferences will start with a page stating “Let’s set up your account”, there will be an arrow in the bottom right to continue.
- After continuing, display Question 1: “What’s your budget?”, the response should have a slider where users can pick a min and max. Users can continue to the next page after a validated response.
- Question 2 is displayed “Where are you looking to live?” List cities, select multiple box that users can pick from. Previous and next arrows in bottom
- Question 3: What type of house are you looking for? (townhomes, detached, apartments, duplex, condos)
- Question 4: How many bedrooms? Allow range, Previous and next arrows in bottom
- Question 5: How many baths? Allow range, Previous and next arrows in bottom
- Question 6: How many square feet? use slider again for a range
- Question 7: Acreage? use slider again for a range *Condition question only if they selected a home type that allows for a yard*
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
