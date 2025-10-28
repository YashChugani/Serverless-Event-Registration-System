# Serverless Event Registration System (AWS)

This is a complete, full-stack serverless web application for managing and registering for events. It's built with React and a suite of AWS services, including AWS Lambda, API Gateway, DynamoDB, Cognito, and SES.

**Live Demo URL:** `https://dev.d2hx4ro27lanrp.amplifyapp.com`

---

## Core Features

### User Features
* **Authentication:** Secure user sign-up, sign-in, and email verification powered by Amazon Cognito.
* **Event Browsing:** View a list of all available events, with filtering by category.
* **Event Registration:** Register for an event with available seats.
* **Automated Waitlist:** If an event is full, users are automatically added to a waitlist.
* **My Registrations:** A personal dashboard to view all registered and waitlisted events.
* **Cancellations:** Users can cancel their registration or waitlist spot.
* **Email Notifications:** Receive confirmation emails for registration, waitlisting, and promotion.

### Admin Features
* **Secure Dashboard:** An "Admin" page accessible only to users in the "Admins" Cognito group.
* **Event CRUD:** Admins can create new events (with image uploads to S3), read all events, and delete events.
* **Event Ownership:** Admins can only delete events that they created.
* **Email Broadcast:** Admins can send a broadcast email to all registered attendees of a specific event.

---

## Key Technical Features

* **Serverless Backend:** All logic is handled by AWS Lambda functions. No servers to manage.
* **Concurrency-Safe:** Uses DynamoDB Transactions to prevent two users from booking the last seat at the same time (race condition solved).
* **Event-Driven:** Uses DynamoDB Streams to asynchronously trigger a Lambda function (`waitlistProcessor`) to promote waitlisted users when a spot opens. This decouples the logic and ensures a fast experience for the user who is cancelling.
* **Multi-Layer Security:**
    1.  **Cognito:** Manages user identity.
    2.  **API Gateway:** A manually configured Cognito Authorizer validates the user's ID token on every API call.
    3.  **Lambda:** Function logic performs fine-grained business-level checks (e.g., "is user in Admins group?", "is user the `creatorId`?").

---

## AWS Services Used

* **AWS Amplify (CLI & Hosting):** For project setup and deploying the React frontend.
* **Amazon Cognito:** For user authentication and role management (Admins vs. Users).
* **Amazon API Gateway:** Provides the REST API "front door" and request authorization.
* **AWS Lambda:** Runs all backend business logic (Node.js).
* **Amazon DynamoDB:** NoSQL database for `Events-table` and `Registrations-table`.
* **DynamoDB Streams:** Triggers the waitlist promotion Lambda.
* **Amazon S3:** For storing event banner images.
* **Amazon SES:** For all transactional emails.
* **Amazon CloudWatch:** For logging and debugging Lambda functions.
* **Amazon IAM:** For managing all service permissions.

---

## How to Run Locally

1.  Clone the repository.
2.  Run `npm install`.
3.  You must have the Amplify CLI installed (`npm install -g @aws-amplify/cli`) and configured (`amplify configure`).
4.  Run `amplify pull` to fetch the backend definition (you may need the App ID from the Amplify Console).
5.  Run `npm start` to launch the React application locally.