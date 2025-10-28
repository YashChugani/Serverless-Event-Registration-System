// // Handles DELETE /registrations/cancel
// const { DynamoDBClient, DeleteItemCommand, UpdateItemCommand } = require('@aws-sdk/client-dynamodb');
// const { marshall } = require('@aws-sdk/util-dynamodb');
// const client = new DynamoDBClient({});

// exports.handler = async (event) => {
//   console.log('Event:', JSON.stringify(event, null, 2));

//   const headers = {
//     "Access-Control-Allow-Origin": "*",
//     "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Amz-User-Agent",
//     "Access-Control-Allow-Methods": "OPTIONS,DELETE" // Allow DELETE
//   };

//   if (event.httpMethod === 'OPTIONS') {
//     return { statusCode: 200, headers, body: 'OK' };
//   }
//   if (event.httpMethod !== 'DELETE') {
//      return { statusCode: 405, headers, body: JSON.stringify({ message: 'Method Not Allowed' }) };
//   }

//   try {
//     // Get registrationId from the request body
//     const body = JSON.parse(event.body);
//     const registrationId = body.registrationId;

//     if (!registrationId) {
//         throw new Error("Missing required field: registrationId in request body");
//     }

//     const userId = event.requestContext.authorizer.claims.sub;

//     // 1. Delete the registration, ensuring it belongs to the calling user
//     const { Attributes } = await client.send(new DeleteItemCommand({
//       TableName: 'Registrations-table',
//       Key: marshall({ id: registrationId }),
//       ConditionExpression: 'userId = :userId', // Only let user delete their own
//       ExpressionAttributeValues: {
//         ':userId': { S: userId },
//       },
//       ReturnValues: 'ALL_OLD', // Return the item that was deleted to check its status
//     }));

//     // If Attributes is null/undefined, the item didn't exist or ConditionExpression failed
//     if (!Attributes) {
//          throw new Error("Registration not found or you are not authorized to cancel it.");
//     }

//     // 2. If the user was 'REGISTERED', increment 'seatsAvailable' in Events-table
//     const deletedStatus = Attributes.status?.S;
//     const eventId = Attributes.eventId?.S;

//     if (deletedStatus === 'REGISTERED' && eventId) {
//       try {
//         await client.send(new UpdateItemCommand({
//           TableName: 'Events-table',
//           Key: marshall({ id: eventId }),
//           UpdateExpression: 'SET seatsAvailable = seatsAvailable + :incr',
//           ExpressionAttributeValues: {
//             ':incr': { N: '1' },
//           },
//           // Optional: Add a condition to prevent incrementing beyond totalSeats if needed
//           // ConditionExpression: 'seatsAvailable < totalSeats'
//         }));
//          console.log(`Incremented seats for event ${eventId}`);
//       } catch (updateError) {
//           console.error(`Failed to increment seats for event ${eventId}:`, updateError);
//           // Decide how critical this is - maybe just log and continue?
//       }
//     } else {
//         console.log(`User status was ${deletedStatus}, no seat increment needed for event ${eventId}.`);
//     }

//     // NOTE: A DynamoDB Stream attached to 'Registrations-table' should handle waitlist promotion
//     // It will trigger on this REMOVE event.

//     return {
//       statusCode: 200,
//       headers,
//       body: JSON.stringify({ message: 'Registration cancelled successfully' }),
//     };
//   } catch (e) {
//     console.error(e);
//     let statusCode = 500;
//     if (e.name === 'ConditionalCheckFailedException' || e.message.includes("not authorized")) {
//       statusCode = 403; // Forbidden
//     } else if (e.message.startsWith("Missing required field")) {
//       statusCode = 400; // Bad Request
//     } else if (e.message.includes("not found")) {
//       statusCode = 404; // Not Found
//     }

//     return {
//       statusCode: statusCode,
//       headers,
//       body: JSON.stringify({ message: 'Error cancelling registration', error: e.message })
//     };
//   }
// };


// Handles DELETE /registrations/cancel
const { DynamoDBClient, DeleteItemCommand, UpdateItemCommand } = require('@aws-sdk/client-dynamodb');
const { marshall } = require('@aws-sdk/util-dynamodb');
const client = new DynamoDBClient({});

exports.handler = async (event) => {
  console.log('Event:', JSON.stringify(event, null, 2));

  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Amz-User-Agent",
    "Access-Control-Allow-Methods": "OPTIONS,DELETE" // Allow DELETE
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: 'OK' };
  }
  if (event.httpMethod !== 'DELETE') {
     return { statusCode: 405, headers, body: JSON.stringify({ message: 'Method Not Allowed' }) };
  }

  try {
    // Get registrationId from the request body
    const body = JSON.parse(event.body);
    const registrationId = body.registrationId;

    if (!registrationId) {
        throw new Error("Missing required field: registrationId in request body");
    }

    const userId = event.requestContext.authorizer.claims.sub;

    // 1. Delete the registration, ensuring it belongs to the calling user
    const { Attributes } = await client.send(new DeleteItemCommand({
      TableName: 'Registrations-table', // Your correct table name
      Key: marshall({ id: registrationId }),
      ConditionExpression: 'userId = :userId', // Only let user delete their own
      ExpressionAttributeValues: {
        ':userId': { S: userId },
      },
      ReturnValues: 'ALL_OLD', // Return the item that was deleted
    }));

    // If Attributes is null/undefined, the item didn't exist or ConditionExpression failed
    if (!Attributes) {
         throw new Error("Registration not found or you are not authorized to cancel it.");
    }

    // 2. SEAT INCREMENT LOGIC REMOVED
    // This logic is now handled by the waitlistProcessor function to prevent race conditions.
    const deletedStatus = Attributes.status?.S;
    console.log(`User status was ${deletedStatus}. Deferring seat count logic to waitlistProcessor.`);


    // NOTE: A DynamoDB Stream attached to 'Registrations-table' will now trigger
    // the waitlistProcessor, which will handle promoting a user OR incrementing the seat count.

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: 'Registration cancelled successfully' }),
    };
  } catch (e) {
    console.error(e);
    let statusCode = 500;
    if (e.name === 'ConditionalCheckFailedException' || e.message.includes("not authorized")) {
      statusCode = 403; // Forbidden
    } else if (e.message.startsWith("Missing required field")) {
      statusCode = 400; // Bad Request
    } else if (e.message.includes("not found")) {
      statusCode = 404; // Not Found
    }

    return {
      statusCode: statusCode,
      headers,
      body: JSON.stringify({ message: 'Error cancelling registration', error: e.message })
    };
  }
};