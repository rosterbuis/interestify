# Fruit Interest API + BotGhost

This API reads a Google Sheet containing:

Fruit | Demand | Trend | Value | Interest

It supports:
- GET /api/interest?fruit=Kitsune
- GET /api/interest-json?fruit=Kitsune
- GET /api/fruits

If SHEET_CSV_URL is empty, it uses data.csv included in this folder.

## 1. Test locally

Install Node.js 18+.

Open a terminal in this folder:

npm install
npm start

Then open:

http://localhost:3000/

Test:

http://localhost:3000/api/interest?fruit=Kitsune

## 2. Connect your Google Sheet

Your Google Sheet should have row 1 exactly like:

Fruit | Demand | Trend | Value | Interest

To publish it:

Google Sheets -> File -> Share -> Publish to web
Select the sheet containing the data.
Choose CSV.
Publish.

Copy the CSV URL into .env:

SHEET_CSV_URL=YOUR_CSV_URL

Restart the API.

The API reads the sheet every time the endpoint is called, so changes in the sheet can be picked up without editing the API.

## 3. Deploy

You need to host this Node.js folder on a service that gives you a public HTTPS URL.

For a typical Node host:
- Build/install command: npm install
- Start command: npm start
- Runtime: Node.js 18+

Set the environment variable:

SHEET_CSV_URL=YOUR_GOOGLE_SHEET_CSV_URL

Optional:

API_KEY=YOUR_SECRET_KEY

After deployment your endpoint will look like:

https://YOUR-DOMAIN.example.com/api/interest?fruit=Kitsune

## 4. BotGhost

Create a slash command:

/interest

Add a required String option:
- Name: fruit
- Description: Fruit name

In the command builder add:
Actions -> Send an API Request

Name the API request:

fruit

Request:
- Method: GET
- URL: https://YOUR-DOMAIN.example.com/api/interest
- URL parameter:
  - Key: fruit
  - Value: the variable for your /interest fruit option

If you enabled API_KEY, also add:
- URL parameter key: key
- Value: YOUR_SECRET_KEY

Test the request in BotGhost.

The /api/interest endpoint intentionally returns plain text so BotGhost can use its API response text directly.

Then add a reply/message action and insert the API request's responseText variable using BotGhost's variable selector.

The result will look like:

🍇 Kitsune
Demand: 10/10
Trend: 1.15x
Value: 640M
Interest: 73M

BotGhost's API Request action is documented by BotGhost:
https://botghost.com/community/how-to-make-a-simple-calculator-command

## 5. Exact data

data.csv contains the exact table supplied for the project, including N/A and #N/A values.
