// import React, { useState, useEffect, useCallback } from 'react';
// import { get, del } from 'aws-amplify/api';
// import { fetchAuthSession } from 'aws-amplify/auth';

// // Styling
// const listContainerStyle = {
//   width: '100%',
// };
// const eventItemStyle = {
//   display: 'flex',
//   justifyContent: 'space-between',
//   alignItems: 'center',
//   padding: '10px',
//   borderBottom: '1px solid #eee',
// };
// const eventNameStyle = {
//   fontWeight: 'bold',
//   flexGrow: 1,
//   marginRight: '10px',
// };
// const deleteButtonStyle = {
//   backgroundColor: '#dc3545',
//   color: 'white',
//   border: 'none',
//   padding: '5px 10px',
//   borderRadius: '4px',
//   cursor: 'pointer',
// };
// const disabledButtonStyle = {
//   ...deleteButtonStyle,
//   backgroundColor: '#a0a0a0',
//   cursor: 'not-allowed',
// };
// const errorStyle = { color: 'red', fontWeight: 'bold' };

// const AdminEventList = () => {
//   const [events, setEvents] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [deletingId, setDeletingId] = useState(null); // Track which event is being deleted

//   // Function to fetch events
//   const fetchEvents = useCallback(async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       const session = await fetchAuthSession();
//       const idToken = session.tokens?.idToken?.toString();
//       if (!idToken) throw new Error('User session or ID token not found.');

//       const restOperation = await get({
//         apiName: 'eventApi',
//         path: '/events',
//         options: {
//           headers: { Authorization: `Bearer ${idToken}` }
//         }
//       }).response;

//       if (restOperation.statusCode !== 200) {
//         const body = await restOperation.body.json();
//         throw new Error(body?.message || 'Failed to fetch events');
//       }

//       const response = await restOperation.body.json();
//       response.sort((a, b) => new Date(b.date) - new Date(a.date)); // Sort by newest first
//       setEvents(response);

//     } catch (err) {
//       console.error('Error fetching events:', err);
//       setError(err.message || 'Could not load events.');
//     } finally {
//       setLoading(false);
//     }
//   }, []); // Empty dependency array

//   // Fetch events on component mount
//   useEffect(() => {
//     fetchEvents();
//   }, [fetchEvents]);

//   // Handler for deleting an event
//   const handleDelete = async (eventId, eventName) => {
//     if (deletingId) return; // Prevent double-clicks

//     if (!window.confirm(`Are you sure you want to delete "${eventName}"? This will delete the event AND all associated registrations.`)) {
//       return;
//     }

//     setDeletingId(eventId);
//     setError(null);

//     try {
//       const session = await fetchAuthSession();
//       const idToken = session.tokens?.idToken?.toString();
//       if (!idToken) throw new Error('User session or ID token not found.');

//       // Call the DELETE method for /events, passing the eventId as a query string parameter
//       const restOperation = await del({
//         apiName: 'eventApi',
//         path: '/events',
//         options: {
//           queryStringParameters: {
//             id: eventId // Pass the eventId here
//           },
//           headers: {
//             Authorization: `Bearer ${idToken}`
//           }
//         }
//       }).response;

//       if (restOperation.statusCode !== 200) {
//         const body = await restOperation.body.json();
//         throw new Error(body?.message || 'Failed to delete event');
//       }

//       alert('Event deleted successfully.');
//       fetchEvents(); // Refresh the list of events

//     } catch (err) {
//       console.error('Error deleting event:', err);
//       setError(`Failed to delete event: ${err.message}`);
//     } finally {
//       setDeletingId(null); // Reset deleting state
//     }
//   };

//   // Render component UI
//   if (loading) return <p>Loading events...</p>;
//   if (error) return <p style={errorStyle}>{error}</p>;

//   return (
//     <div style={listContainerStyle}>
//       {events.length === 0 ? (
//         <p>No events found.</p>
//       ) : (
//         events.map(event => (
//           <div key={event.id} style={eventItemStyle}>
//             <div style={eventNameStyle}>
//               {event.name}
//               <span style={{ color: '#555', fontSize: '0.8em', marginLeft: '10px' }}>
//                 ({new Date(event.date).toLocaleDateString()})
//               </span>
//             </div>
//             <button
//               style={deletingId === event.id ? disabledButtonStyle : deleteButtonStyle}
//               onClick={() => handleDelete(event.id, event.name)}
//               disabled={deletingId === event.id}
//             >
//               {deletingId === event.id ? 'Deleting...' : 'Delete'}
//             </button>
//           </div>
//         ))
//       )}
//     </div>
//   );
// };

// export default AdminEventList;

import React, { useState, useEffect, useCallback } from 'react';
import { get, del } from 'aws-amplify/api';
import { fetchAuthSession } from 'aws-amplify/auth'; // Import fetchAuthSession

// Styling
const listContainerStyle = {
  width: '100%',
};
const eventItemStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '10px',
  borderBottom: '1px solid #eee',
};
const eventNameStyle = {
  fontWeight: 'bold',
  flexGrow: 1,
  marginRight: '10px',
};
const deleteButtonStyle = {
  backgroundColor: '#dc3545',
  color: 'white',
  border: 'none',
  padding: '5px 10px',
  borderRadius: '4px',
  cursor: 'pointer',
};
const disabledButtonStyle = {
  ...deleteButtonStyle,
  backgroundColor: '#a0a0a0',
  cursor: 'not-allowed',
};
const errorStyle = { color: 'red', fontWeight: 'bold' };

const AdminEventList = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null); // **FIX 1: State for current user ID**
  const [filter, setFilter] = useState('mine'); // 'mine' or 'all'

  // Function to fetch events and user ID
  const fetchEventsAndUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken?.toString();
      const userId = session.tokens?.idToken?.payload?.sub; // **FIX 1: Get current user's ID**

      if (!idToken || !userId) throw new Error('User session or ID token not found.');
      setCurrentUserId(userId); // **FIX 1: Save user ID**

      const restOperation = await get({
        apiName: 'eventApi',
        path: '/events',
        options: {
          headers: { Authorization: `Bearer ${idToken}` }
        }
      }).response;

      if (restOperation.statusCode !== 200) {
        const body = await restOperation.body.json();
        throw new Error(body?.message || 'Failed to fetch events');
      }

      const response = await restOperation.body.json();
      response.sort((a, b) => new Date(b.date) - new Date(a.date));
      setEvents(response);

    } catch (err) {
      console.error('Error fetching events:', err);
      setError(err.message || 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }, []); // Empty dependency array

  useEffect(() => {
    fetchEventsAndUser();
  }, [fetchEventsAndUser]);

  // Handler for deleting an event
  const handleDelete = async (eventId, eventName) => {
    if (deletingId) return;

    if (!window.confirm(`Are you sure you want to delete "${eventName}"? This will delete the event AND all associated registrations.`)) {
      return;
    }

    setDeletingId(eventId);
    setError(null);

    try {
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken?.toString();
      if (!idToken) throw new Error('User session or ID token not found.');

      // **FIX 2: Use 'queryParams' instead of 'queryStringParameters'**
      const restOperation = await del({
        apiName: 'eventApi',
        path: '/events',
        options: {
          queryParams: { // <-- **THIS IS THE FIX FOR THE 400 ERROR**
            id: eventId
          },
          headers: {
            Authorization: `Bearer ${idToken}`
          }
        }
      }).response;

      if (restOperation.statusCode !== 200) {
        const body = await restOperation.body.json();
        throw new Error(body?.message || 'Failed to delete event');
      }

      alert('Event deleted successfully.');
      fetchEventsAndUser(); // Refresh the list

    } catch (err) {
      console.error('Error deleting event:', err);
      setError(`Failed to delete event: ${err.message || 'Unknown error'}`);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <p>Loading events...</p>;
  if (error) return <p style={errorStyle}>{error}</p>;

  return (
    <div style={listContainerStyle}>
      <div style={{ marginBottom: '10px' }}>
        <button
          style={{ fontWeight: filter === 'mine' ? 'bold' : 'normal', marginRight: '10px' }}
          onClick={() => setFilter('mine')}
        >
          My Events
        </button>
        <button
          style={{ fontWeight: filter === 'all' ? 'bold' : 'normal' }}
          onClick={() => setFilter('all')}
        >
          All Events
        </button>
      </div>
      {events.length === 0 ? (
        <p>No events found.</p>
      ) : (
        events.filter(event => {
            if (filter === 'all') return true;
            // Show owned events AND old events without a creator
            return event.creatorId === currentUserId || event.creatorId === undefined;
          }).map(event => (
          <div key={event.id} style={eventItemStyle}>
            <div style={eventNameStyle}>
              {event.name}
              <span style={{ color: '#555', fontSize: '0.8em', marginLeft: '10px' }}>
                ({new Date(event.date).toLocaleDateString()})
              </span>

              <span style={{ color: '#007bff', fontSize: '0.8em', marginLeft: '10px', fontWeight: 'normal' }}>
                ({(event.totalSeats - event.seatsAvailable)} / {event.totalSeats} registered)
              </span>
            </div>

            {/* **FIX 1: Only show delete button if user is the creator** */}
            {currentUserId === event.creatorId ? (
              <button
                style={deletingId === event.id ? disabledButtonStyle : deleteButtonStyle}
                onClick={() => handleDelete(event.id, event.name)}
                disabled={deletingId === event.id}
              >
                {deletingId === event.id ? 'Deleting...' : 'Delete'}
              </button>
            ) : (
              <button style={disabledButtonStyle} disabled>
                (Not Owner)
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
};

export default AdminEventList;