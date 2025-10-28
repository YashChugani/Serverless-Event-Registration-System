// Handles POST /events/broadcast
const { DynamoDBClient, QueryCommand } = require('@aws-sdk/client-dynamodb');
const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');
const { unmarshall } = require('@aws-sdk/util-dynamodb');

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
    const { eventId, subject, message } = body; 
    if (!eventId || !subject || !message) {
      throw new Error('Missing required fields: eventId, subject, message');
    }

    // 1. Check if user is Admin
    const userGroups = event.requestContext?.authorizer?.claims?.['cognito:groups'] || [];
    if (!userGroups.includes('Admins')) {
      throw new Error('Forbidden: Admins only.');
    }

    // 2. Get all REGISTERED users for the event
    const { Items } = await client.send(new QueryCommand({
      TableName: 'Registrations-table',
      IndexName: 'by-event-id', 
      KeyConditionExpression: 'eventId = :eventId',
      FilterExpression: '#status = :status',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: {
        ':eventId': { S: eventId },
        ':status': { S: 'REGISTERED' },
      },
    }));

    const registrations = Items.map(item => unmarshall(item));
    const emailList = registrations.map(reg => reg.userEmail);

    if (emailList.length === 0) {
      return { statusCode: 200, headers, body: JSON.stringify({ message: 'No registered users to email for this event.' }) };
    }

    // 3. Send email to all of them
    // Note: SES SendBulkTemplatedEmail is better for large scale, but SendEmail is simpler
    for (const email of emailList) {
      await sesClient.send(new SendEmailCommand({
        Source: FROM_EMAIL,
        Destination: { ToAddresses: [email] },
        Message: {
          Subject: { Data: `[Event Update] ${subject}` },
          Body: { Text: { Data: message } },
        },
      }));
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: `Broadcast sent to ${emailList.length} users for event ${eventId}.` }),
    };
  } catch (e) {
    console.error(e);
     return {
      statusCode: e.message.startsWith('Forbidden') ? 403 : (e.message.startsWith('Missing required') ? 400 : 500),
      headers,
      body: JSON.stringify({ message: 'Error', error: e.message })
    };
  }
};