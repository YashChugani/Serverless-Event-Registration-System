// // Handles GET /events, POST /events, DELETE /events?id=...
// const { DynamoDBClient, ScanCommand, PutItemCommand, DeleteItemCommand } = require('@aws-sdk/client-dynamodb');
// const { marshall, unmarshall } = require('@aws-sdk/util-dynamodb');
// const crypto = require('crypto');
// const client = new DynamoDBClient({});


// exports.handler = async (event) => {
//   console.log('Event:', JSON.stringify(event, null, 2));

//   // Define CORS headers
//   const headers = {
//     "Access-Control-Allow-Origin": "*",
//     "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Amz-User-Agent",
//     "Access-Control-Allow-Methods": "OPTIONS,GET,POST,PUT,DELETE" // Allow necessary methods
//   };

//   // Handle pre-flight OPTIONS requests for CORS
//   if (event.httpMethod === 'OPTIONS') {
//     return {
//       statusCode: 200,
//       headers,
//       body: JSON.stringify({ message: 'CORS preflight successful' })
//     };
//   }

//   let response;

//   try {
//     const userGroups = event.requestContext?.authorizer?.claims?.['cognito:groups'] || [];
//     const isAdmin = userGroups.includes('Admins');

//     if (event.httpMethod === 'GET' && event.path === '/events') {
//       // GET /events - List all events (Public access)
//       const { Items } = await client.send(new ScanCommand({ TableName: 'Events-table' }));
//       response = {
//         statusCode: 200,
//         headers,
//         body: JSON.stringify(Items.map(item => unmarshall(item))),
//       };
//     }
//     else if (event.httpMethod === 'POST' && event.path === '/events') {
//       // POST /events - Create a new event (ADMIN ONLY)
//       if (!isAdmin) {
//         throw new Error('Forbidden: Admins only.');
//       }
//       const body = JSON.parse(event.body);
//       const eventId = crypto.randomUUID();
//       const item = {
//         id: eventId,
//         name: body.name,
//         description: body.description,
//         date: body.date,
//         totalSeats: Number(body.totalSeats),
//         seatsAvailable: Number(body.totalSeats), // Seats available starts at total
//         imageUrl: body.imageUrl || null // Expecting S3 key from frontend
//       };
//       await client.send(new PutItemCommand({
//         TableName: 'Events-table',
//         Item: marshall(item),
//       }));
//       response = {
//         statusCode: 201,
//         headers,
//         body: JSON.stringify(item),
//       };
//     }
//     else if (event.httpMethod === 'DELETE' && event.path === '/events') {
//       // DELETE /events?id=... - Delete an event (ADMIN ONLY)
//       if (!isAdmin) {
//         throw new Error('Forbidden: Admins only.');
//       }
//       const eventId = event.queryStringParameters?.id; // Get ID from query string
//       if (!eventId) {
//         throw new Error('Event ID query parameter is required for DELETE.');
//       }

//       await client.send(new DeleteItemCommand({
//         TableName: 'Events-table',
//         Key: marshall({ id: eventId }),
//       }));
//       // TODO: Also delete all registrations for this event (or handle cascading delete via DynamoDB Streams)
//       response = {
//         statusCode: 200,
//         headers,
//         body: JSON.stringify({ message: 'Event deleted' }),
//       };
//     }
//     else {
//       // Handle other paths or methods if necessary, or return 404/405
//       response = {
//         statusCode: 404,
//         headers,
//         body: JSON.stringify({ message: 'Not Found' }),
//       };
//     }
//   } catch (e) {
//     console.error(e);
//     response = {
//       statusCode: e.message.startsWith('Forbidden') ? 403 : 500,
//       headers,
//       body: JSON.stringify({ message: 'Error', error: e.message }),
//     };
//   }
//   return response;
// };

// Handles GET /events, POST /events, DELETE /events?id=...
const { DynamoDBClient, ScanCommand, PutItemCommand, DeleteItemCommand, QueryCommand, BatchWriteItemCommand } = require('@aws-sdk/client-dynamodb');
const { marshall, unmarshall } = require('@aws-sdk/util-dynamodb');
const crypto = require('crypto');
const client = new DynamoDBClient({});


exports.handler = async (event) => {
  console.log('Event:', JSON.stringify(event, null, 2));

  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Amz-User-Agent",
    "Access-Control-Allow-Methods": "OPTIONS,GET,POST,PUT,DELETE"
  };

  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: 'CORS preflight successful' })
    };
  }

  let response;

  try {
    const userGroups = event.requestContext?.authorizer?.claims?.['cognito:groups'] || [];
    const isAdmin = userGroups.includes('Admins');
    // **FIX 1: Get the user's ID (the 'sub' claim)**
    const creatorId = event.requestContext?.authorizer?.claims?.sub;

    if (event.httpMethod === 'GET' && event.path === '/events') {
      // GET /events - List all events
      const { Items } = await client.send(new ScanCommand({ TableName: 'Events-table' }));
      response = {
        statusCode: 200,
        headers,
        body: JSON.stringify(Items.map(item => unmarshall(item))),
      };
    }
    else if (event.httpMethod === 'POST' && event.path === '/events') {
      // POST /events - Create a new event (ADMIN ONLY)
      if (!isAdmin) {
        throw new Error('Forbidden: Admins only.');
      }
      if (!creatorId) {
        throw new Error('Forbidden: Creator ID not found in token.');
      }

      const body = JSON.parse(event.body);
      const eventId = crypto.randomUUID();
      const item = {
        id: eventId,
        name: body.name,
        description: body.description,
        date: body.date,
        totalSeats: Number(body.totalSeats),
        seatsAvailable: Number(body.totalSeats),
        imageUrl: body.imageUrl || null,
        location: body.location || null,
        category: body.category || 'General',
        // **FIX 1: Save the creator's ID**
        creatorId: creatorId
      };
      await client.send(new PutItemCommand({
        TableName: 'Events-table',
        Item: marshall(item),
      }));
      response = {
        statusCode: 201,
        headers,
        body: JSON.stringify(item),
      };
    }
    else if (event.httpMethod === 'DELETE' && event.path === '/events') {
      // DELETE /events?id=... - Delete an event (ADMINS ONLY, CREATOR ONLY)
      if (!isAdmin) {
        throw new Error('Forbidden: Admins only.');
      }
      if (!creatorId) {
        throw new Error('Forbidden: User ID not found in token.');
      }

      const eventId = event.queryStringParameters?.id;
      if (!eventId) {
        throw new Error('Event ID query parameter is required for DELETE.');
      }

      // 1. Find all registrations for this event
      console.log(`Deleting event ${eventId}. First, finding registrations...`);
      const queryParams = {
        TableName: 'Registrations-table',
        IndexName: 'by-event-id',
        KeyConditionExpression: 'eventId = :eventId',
        ExpressionAttributeValues: {
          ':eventId': { S: eventId },
        },
      };

      const { Items: registrationItems } = await client.send(new QueryCommand(queryParams));

      if (registrationItems && registrationItems.length > 0) {
        console.log(`Found ${registrationItems.length} registrations to delete.`);
        // 2. Create a batch delete request (max 25 items at a time)
        const deleteRequests = registrationItems.slice(0, 25).map(item => ({
          DeleteRequest: {
            Key: { id: item.id },
          },
        }));

        const batchWriteParams = {
          RequestItems: {
            'Registrations-table': deleteRequests,
          },
        };

        // 3. Execute the batch delete
        await client.send(new BatchWriteItemCommand(batchWriteParams));
        console.log(`Successfully deleted ${deleteRequests.length} registrations.`);
      } else {
        console.log('No registrations found for this event.');
      }

      // 4. Now, delete the main event item, **BUT ONLY IF YOU ARE THE CREATOR**
      console.log(`Attempting to delete event. User ${creatorId} is deleting event ${eventId}.`);
      await client.send(new DeleteItemCommand({
        TableName: 'Events-table',
        Key: marshall({ id: eventId }),
        // **FIX 1: Add ConditionExpression to check creatorId**
        ConditionExpression: 'creatorId = :creatorId',
        ExpressionAttributeValues: {
          ':creatorId': { S: creatorId }
        }
      }));

      response = {
        statusCode: 200,
        headers,
        body: JSON.stringify({ message: `Event ${eventId} and all associated registrations deleted successfully.` }),
      };
    }
    else {
      response = {
        statusCode: 404,
        headers,
        body: JSON.stringify({ message: 'Not Found' }),
      };
    }
  } catch (e) {
    console.error(e);
    let statusCode = 500;
    // **FIX 1: Handle the new "creator-only" error**
    if (e.name === 'ConditionalCheckFailedException') {
      statusCode = 403; // Forbidden
      e.message = 'Forbidden: You can only delete events that you created.';
    } else if (e.message.startsWith('Forbidden')) {
        statusCode = 403;
    } else if (e.message.startsWith('Event ID query parameter')) {
        statusCode = 400; // Bad Request
    } else if (e.name === 'ResourceNotFoundException') {
        statusCode = 404;
    }

    response = {
      statusCode: statusCode,
      headers,
      body: JSON.stringify({ message: 'Error', error: e.message }),
    };
  }
  return response;
};