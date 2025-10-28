// Handles POST /events/register
const { DynamoDBClient, TransactWriteItemsCommand, PutItemCommand } = require('@aws-sdk/client-dynamodb');
const { marshall } = require('@aws-sdk/util-dynamodb');
const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');
const crypto = require('crypto');

const client = new DynamoDBClient({});
const sesClient = new SESClient({});
const FROM_EMAIL = 'yashchugani494@gmail.com'; 

exports.handler = async (event) => {
  console.log('Event:', JSON.stringify(event, null, 2));

  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Amz-User-Agent",
    "Access-Control-Allow-Methods": "OPTIONS,POST"
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: 'OK' };
  }
  if (event.httpMethod !== 'POST') {
     return { statusCode: 405, headers, body: JSON.stringify({ message: 'Method Not Allowed' }) };
  }

  try {
    const body = JSON.parse(event.body);
    const { eventId } = body; // Expect eventId in the body now
    if (!eventId) {
      throw new Error('Missing required field: eventId');
    }

    const userId = event.requestContext.authorizer.claims.sub;
    const userEmail = event.requestContext.authorizer.claims.email;
    const registrationId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    // Try to register (decrement seats)
    await client.send(new TransactWriteItemsCommand({
      TransactItems: [
        {
          // 1. Decrement 'seatsAvailable'
          Update: {
            TableName: 'Events-table',
            Key: marshall({ id: eventId }),
            UpdateExpression: 'SET seatsAvailable = seatsAvailable - :decr',
            ConditionExpression: 'seatsAvailable > :zero', // Fails if 0
            ExpressionAttributeValues: {
              ':decr': { N: '1' },
              ':zero': { N: '0' },
            },
          },
        },
        {
          // 2. Create registration record
          Put: {
            TableName: 'Registrations-table',
            Item: marshall({
              id: registrationId,
              eventId: eventId,
              userId: userId,
              userEmail: userEmail,
              status: 'REGISTERED',
              createdAt: createdAt, // For waitlist ordering
            }),
            ConditionExpression: 'attribute_not_exists(id)', // Basic check
            // Stronger check: Ensure user isn't already registered/waitlisted for THIS event
            // This requires a GSI or careful query before transaction
          },
        },
      ],
    }));

    // If success, send confirmation email
    await sendEmail(
      userEmail,
      'Registration Confirmed!',
      `You are successfully registered for event ${eventId}. Your registration ID is ${registrationId}.`
    );

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({ message: 'Registered successfully', status: 'REGISTERED', registrationId: registrationId }),
    };

  } catch (e) {
    // Check if it was a ConditionalCheckFailedException (e.g., duplicate registration or event full)
    if (e.name === 'TransactionCanceledException' && e.CancellationReasons) {
      const reasonCode = e.CancellationReasons[0]?.Code; // Reason for the first failed transaction item
      const itemIndex = e.CancellationReasons.findIndex(r => r.Code !== 'None'); // Find which part failed

      // Check if it's because the event is full (Update condition failed)
      if (itemIndex === 0 && reasonCode === 'ConditionalCheckFailed') {
        // Event is full. Add to waitlist.
        try {
          const waitlistId = crypto.randomUUID(); // Use new ID for waitlist entry
          const waitlistCreatedAt = new Date().toISOString();
          await client.send(new PutItemCommand({
            TableName: 'Registrations-table',
            Item: marshall({
              id: waitlistId,
              eventId: JSON.parse(event.body).eventId, // Re-read from body just in case
              userId: event.requestContext.authorizer.claims.sub,
              userEmail: event.requestContext.authorizer.claims.email,
              status: 'WAITLISTED',
              createdAt: waitlistCreatedAt, // Crucial for ordering
            }),
            ConditionExpression: 'attribute_not_exists(id)', // Basic check
            // Stronger check needed here too
          }));

          await sendEmail(
            event.requestContext.authorizer.claims.email,
            'You are on the Waitlist',
            `The event ${JSON.parse(event.body).eventId} is currently full. You have been added to the waitlist.`
          );

          return {
            statusCode: 200, // Still a success from user perspective
            headers,
            body: JSON.stringify({ message: 'Event full. Added to waitlist.', status: 'WAITLISTED', registrationId: waitlistId }),
          };
        } catch (waitlistError) {
           console.error("Waitlist Put Error:", waitlistError);
           // Handle potential duplicate waitlist entry if ConditionExpression fails
           if (waitlistError.name === 'ConditionalCheckFailedException') {
               return { statusCode: 409, headers, body: JSON.stringify({ message: 'Conflict: Already registered or waitlisted.' }) };
           }
           return { statusCode: 500, headers, body: JSON.stringify({ message: 'Error adding to waitlist' }) };
        }
      }
      // It might be a duplicate registration (Put condition failed)
      else if (itemIndex === 1 && reasonCode === 'ConditionalCheckFailed') {
         return { statusCode: 409, headers, body: JSON.stringify({ message: 'Conflict: Already registered or waitlisted.' }) };
      }
      // Other transaction error
       console.error("Transaction Error Details:", e);
       return { statusCode: 500, headers, body: JSON.stringify({ message: 'Transaction failed for unknown reason' }) };
    }

    // Other errors (like missing eventId)
    console.error("General Error:", e);
     return {
      statusCode: e.message.startsWith('Missing required') ? 400 : 500,
      headers,
      body: JSON.stringify({ message: 'Error', error: e.message })
    };
  }
};

async function sendEmail(to, subject, body) {
  const params = {
    Source: FROM_EMAIL,
    Destination: { ToAddresses: [to] },
    Message: {
      Subject: { Data: subject },
      Body: { Text: { Data: body } },
    },
  };
  try {
    await sesClient.send(new SendEmailCommand(params));
    console.log(`Email sent successfully to ${to}`);
  } catch (emailError) {
    console.error(`Failed to send email to ${to}:`, emailError);
    // Decide if you want to throw error or just log it
  }
}