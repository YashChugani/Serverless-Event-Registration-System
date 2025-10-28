// const { DynamoDBClient, QueryCommand, UpdateItemCommand } = require('@aws-sdk/client-dynamodb');
// const { marshall, unmarshall } = require('@aws-sdk/util-dynamodb');
// const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');

// const client = new DynamoDBClient({});
// const sesClient = new SESClient({});
// const FROM_EMAIL = 'yashchugani494@gmail.com';

// exports.handler = async (event) => {
//   console.log('Stream event:', JSON.stringify(event, null, 2));

//   for (const record of event.Records) {
//     if (record.eventName === 'REMOVE') {
//       const oldImage = unmarshall(record.dynamodb.OldImage);

//       // Only trigger if a REGISTERED user was removed
//       if (oldImage.status === 'REGISTERED') {
//         const eventId = oldImage.eventId;

//         // Find the *next* person on the waitlist for this event
//         const { Items } = await client.send(new QueryCommand({
//           TableName: 'Registrations-table',
//           IndexName: 'by-event-id',
//           KeyConditionExpression: 'eventId = :eventId',
//           FilterExpression: '#status = :status',
//           ExpressionAttributeNames: { '#status': 'status' },
//           ExpressionAttributeValues: {
//             ':eventId': { S: eventId },
//             ':status': { S: 'WAITLISTED' },
//           },
//           Limit: 1, // Get only the first person
//           ScanIndexForward: true, // true = oldest first (based on sort key 'createdAt')
//         }));

//         if (Items.length > 0) {
//           const waitlistedUser = unmarshall(Items[0]);

//           // Promote them!
//           try {
//             await client.send(new UpdateItemCommand({
//               TableName: 'Registrations-table',
//               Key: marshall({ id: waitlistedUser.id }),
//               UpdateExpression: 'SET #status = :newStatus',
//               ExpressionAttributeNames: { '#status': 'status' },
//               ExpressionAttributeValues: {
//                 ':newStatus': { S: 'REGISTERED' },
//               },
//             }));

//             // Send them an email
//             await sendEmail(
//               waitlistedUser.userEmail,
//               "You're off the waitlist!",
//               `Good news! A spot has opened up for the event. You are now successfully registered.`
//             );
//           } catch (e) {
//             console.error('Error promoting user:', e);
//           }
//         }
//         // If no one is on the waitlist, 'seatsAvailable' was already incremented
//         // by the cancellationHandler, so we don't need to do anything.
//       }
//     }
//   }
//   return 'Done';
// };

// async function sendEmail(to, subject, body) {
//   const params = {
//     Source: FROM_EMAIL,
//     Destination: { ToAddresses: [to] },
//     Message: {
//       Subject: { Data: subject },
//       Body: { Text: { Data: body } },
//     },
//   };
//   await sesClient.send(new SendEmailCommand(params));
// }


const { DynamoDBClient, QueryCommand, UpdateItemCommand } = require('@aws-sdk/client-dynamodb');
const { marshall, unmarshall } = require('@aws-sdk/util-dynamodb');
const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');

const client = new DynamoDBClient({});
const sesClient = new SESClient({});
// Your FROM_EMAIL is already correctly set
const FROM_EMAIL = 'yashchugani494@gmail.com';

exports.handler = async (event) => {
  console.log('Stream event:', JSON.stringify(event, null, 2));

  for (const record of event.Records) {
    // Only process REMOVE events (when a user cancels or is deleted)
    if (record.eventName === 'REMOVE') {
      // unmarshall the data of the user who was removed
      const oldImage = unmarshall(record.dynamodb.OldImage);

      // Only trigger if the user who left was 'REGISTERED'
      if (oldImage.status === 'REGISTERED') {
        const eventId = oldImage.eventId;
        console.log(`Registered user left event ${eventId}. Checking waitlist...`);

        // Find the *next* person on the waitlist for this event
        const { Items } = await client.send(new QueryCommand({
          TableName: 'Registrations-table', // Your correct table name
          IndexName: 'by-event-id', // Your correct index name
          KeyConditionExpression: 'eventId = :eventId',
          FilterExpression: '#status = :status',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: {
            ':eventId': { S: eventId },
            ':status': { S: 'WAITLISTED' },
          },
          Limit: 1, // Get only the first person
          ScanIndexForward: true, // true = oldest first (based on sort key 'createdAt')
        }));

        // --- START OF MODIFICATION ---

        if (Items && Items.length > 0) {
          // A user was found on the waitlist
          const waitlistedUser = unmarshall(Items[0]);
          console.log(`Found user ${waitlistedUser.userEmail} on waitlist. Promoting them.`);

          // Promote them!
          try {
            await client.send(new UpdateItemCommand({
              TableName: 'Registrations-table', // Your correct table name
              Key: marshall({ id: waitlistedUser.id }),
              UpdateExpression: 'SET #status = :newStatus',
              ExpressionAttributeNames: { '#status': 'status' },
              ExpressionAttributeValues: {
                ':newStatus': { S: 'REGISTERED' },
              },
            }));

            // Send them an email
            await sendEmail(
              waitlistedUser.userEmail,
              "You're off the waitlist!",
              `Good news! A spot has opened up for the event. You are now successfully registered.`
            );
          } catch (e) {
            console.error('Error promoting user:', e);
          }
        } else {
          // No one was on the waitlist.
          // **ADD THIS BLOCK** to give the seat back to the event.
          console.log(`No user found on waitlist for event ${eventId}. Incrementing seat count.`);
          try {
            await client.send(new UpdateItemCommand({
              TableName: 'Events-table', // Your correct table name
              Key: marshall({ id: eventId }),
              UpdateExpression: 'SET seatsAvailable = seatsAvailable + :incr',
              ExpressionAttributeValues: {
                ':incr': { N: '1' },
              },
              // Optional: Add condition to prevent going over max
              // ConditionExpression: 'seatsAvailable < totalSeats'
            }));
             console.log(`Incremented seats for event ${eventId}`);
          } catch (updateError) {
            console.error(`Failed to increment seats for event ${eventId}:`, updateError);
          }
        }
        // --- END OF MODIFICATION ---

      } else {
         console.log(`A user with status ${oldImage.status} was removed. No action taken.`);
      }
    }
  }
  return 'Done';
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
      // Don't throw error, just log it so the rest of the stream can process
  }
}