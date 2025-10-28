import React, { useState, useEffect, useCallback } from 'react';
import { get, del } from 'aws-amplify/api'; // Correct imports
import { fetchAuthSession } from 'aws-amplify/auth'; // Import fetchAuthSession
import { Link } from 'react-router-dom';

// Styling
const containerStyle = { padding: '20px', maxWidth: '800px', margin: '20px auto' };
const regCardStyle = {
  border: '1px solid #ccc',
  padding: '16px',
  margin: '15px 0',
  display: 'flex',
  flexWrap: 'wrap', // Allow wrapping on small screens
  justifyContent: 'space-between',
  alignItems: 'center',
  borderRadius: '8px',
  backgroundColor: '#f9f9f9',
  gap: '10px', // Add gap between items
};
const eventInfoStyle = { flexGrow: 1 }; // Allow text to take up space
const eventLinkStyle = {
  color: '#007bff',
  textDecoration: 'none',
  fontWeight: 'bold',
};
const statusStyle = {
    fontWeight: 'bold',
    padding: '4px 8px',
    borderRadius: '12px',
    color: 'white',
    fontSize: '0.9em',
    marginLeft: '10px', // Space status from date
    display: 'inline-block', // Ensure badge layout
};
const registeredStyle = { ...statusStyle, backgroundColor: '#28a745' }; // Green
const waitlistedStyle = { ...statusStyle, backgroundColor: '#ffc107', color: '#111' }; // Orange
const cancelButtonStyle = {
    backgroundColor: '#dc3545', // Red
    color: 'white',
    border: 'none',
    padding: '8px 15px',
    borderRadius: '5px',
    cursor: 'pointer',
    fontWeight: 'bold',
    whiteSpace: 'nowrap', // Prevent button text wrapping
};
const disabledCancelButtonStyle = { ...cancelButtonStyle, backgroundColor: '#a0a0a0', cursor: 'not-allowed' };
const errorStyle = { color: 'red', marginTop: '15px', fontWeight: 'bold' };

// MyRegistrationsPage component definition
const MyRegistrationsPage = () => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null); // Track which registration is being cancelled

  // Fetch user's registrations and associated event names
  const fetchRegistrations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // --- Get Auth Token ---
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken?.toString();
      if (!idToken) {
        throw new Error('User session or ID token not found.');
      }
      const authHeader = { Authorization: `Bearer ${idToken}` };
      // --- End Auth Token ---

      // Fetch both registrations and all events in parallel, adding header
      const [regOperation, eventOperation] = await Promise.all([
        get({ apiName: 'eventApi', path: '/registrations', options: { headers: authHeader } }).response,
        get({ apiName: 'eventApi', path: '/events', options: { headers: authHeader } }).response
      ]);

      // Check status codes before parsing JSON
      if (regOperation.statusCode !== 200) {
          const regErrorBody = await regOperation.body.json();
          throw new Error(regErrorBody?.message || `Failed to fetch registrations (${regOperation.statusCode})`);
      }
      if (eventOperation.statusCode !== 200) {
           const eventErrorBody = await eventOperation.body.json();
          throw new Error(eventErrorBody?.message || `Failed to fetch events (${eventOperation.statusCode})`);
      }

      const [regData, eventData] = await Promise.all([
          regOperation.body.json(),
          eventOperation.body.json()
      ]);

      const eventsMap = new Map(eventData.map(e => [e.id, e.name]));
      const combinedData = regData.map(reg => ({
        ...reg,
        eventName: eventsMap.get(reg.eventId) || 'Unknown Event'
      })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setRegistrations(combinedData);
    } catch (err) {
      console.error('Error fetching registrations:', err);
      setError(`Failed to load your registrations: ${err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  }, []); // Empty dependency array, fetch only once on mount or when manually called

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  // Handler for cancelling a registration
  const handleCancel = async (registrationId) => {
    if (cancellingId) return; // Prevent double clicks
    if (!window.confirm('Are you sure you want to cancel this registration/waitlist spot?')) return;

    setCancellingId(registrationId);
    setError(null);

    try {
      // --- Get Auth Token ---
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken?.toString();
      if (!idToken) {
        throw new Error('User session or ID token not found.');
      }
      // --- End Auth Token ---

      // Use 'del' function, add header manually
      const restOperation = await del({
          apiName: 'eventApi',
          path: '/registrations/cancel',
          options: {
              body: { registrationId: registrationId },
              headers: { // Add header
                  Authorization: `Bearer ${idToken}`
              }
           }
      }).response;

       // Check status code
       if (restOperation.statusCode !== 200) {
          const errorBody = await restOperation.body.json();
          throw new Error(errorBody?.message || `API returned status ${restOperation.statusCode}`);
      }
      await restOperation.body.json(); // Consume response body

      alert('Registration cancelled successfully.');
      fetchRegistrations(); // Refetch list for consistency

    } catch (err) {
      console.error('Error cancelling registration:', err);
      // Set user-friendly error message
      setError(`Cancellation failed: ${err.message || 'Please try again.'}`);
    } finally {
      setCancellingId(null); // Reset loading state
    }
  };

  // Render loading state
  if (loading) return <h2 style={containerStyle}>Loading your registrations...</h2>;

  return (
    <div style={containerStyle}>
      <h1>My Registrations</h1>
      {/* Display error message if any */}
      {error && <p style={errorStyle}>{error}</p>}

      {/* Check if there are any registrations */}
      {registrations.length === 0 ? (
        <p>You haven't registered for any events yet.</p>
      ) : (
        // Map through registrations and display each one
        registrations.map(reg => (
          <div key={reg.id} style={regCardStyle}>
            {/* Event details */}
            <div style={eventInfoStyle}>
              <h3>
                {/* Link to the event details page */}
                <Link to={`/event/${reg.eventId}`} style={eventLinkStyle}>
                  {reg.eventName}
                </Link>
              </h3>
              <p style={{ margin: '5px 0', color: '#555', fontSize: '0.9em' }}>
                Joined on {new Date(reg.createdAt).toLocaleDateString()}
                <span style={reg.status === 'REGISTERED' ? registeredStyle : waitlistedStyle}>
                  {reg.status}
                </span>
              </p>
            </div>
            {/* Cancel button */}
            <button
              onClick={() => handleCancel(reg.id)}
              // Disable button if this specific registration is being cancelled
              disabled={cancellingId === reg.id}
              style={cancellingId === reg.id ? disabledCancelButtonStyle : cancelButtonStyle}
            >
              {cancellingId === reg.id ? 'Cancelling...' : 'Cancel'}
            </button>
          </div>
        ))
      )}
    </div>
  );
};

export default MyRegistrationsPage;