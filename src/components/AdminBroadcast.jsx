import React, { useState, useEffect } from 'react';
import { get, post } from 'aws-amplify/api'; // Correct imports
import { fetchAuthSession } from 'aws-amplify/auth'; // Import fetchAuthSession

// Basic styling
const formStyle = { display: 'flex', flexDirection: 'column', gap: '15px' };
const inputStyle = { padding: '10px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '1rem' };
const labelStyle = { marginBottom: '-10px', fontWeight: 'bold', fontSize: '0.9rem' };
const buttonStyle = { padding: '12px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold' };
const disabledButtonStyle = { ...buttonStyle, backgroundColor: '#a0a0a0', cursor: 'not-allowed' };
const errorStyle = { color: 'red', marginTop: '10px', fontWeight: 'bold' };
const successStyle = { color: 'green', marginTop: '10px', fontWeight: 'bold' };

// AdminBroadcast component definition
const AdminBroadcast = () => {
  const [events, setEvents] = useState([]); // List of events for the dropdown
  const [selectedEventId, setSelectedEventId] = useState(''); // Store selected event ID
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Fetch all events when the component mounts
  useEffect(() => {
    let isMounted = true;
    const fetchEvents = async () => {
      setError(null); // Clear error on fetch attempt
      try {
        // --- Get Auth Token ---
        const session = await fetchAuthSession();
        const idToken = session.tokens?.idToken?.toString();
        if (!idToken) throw new Error('User session or ID token not found.');
        const authHeader = { Authorization: `Bearer ${idToken}` };
        // --- End Auth Token ---

        // Use the 'get' function with manual header
        const restOperation = await get({
          apiName: 'eventApi',
          path: '/events',
          options: { headers: authHeader } // Add header
        }).response;

        // Check status code before parsing JSON
        if (restOperation.statusCode !== 200) {
            const errorBody = await restOperation.body.json();
            throw new Error(errorBody?.message || `API returned status ${restOperation.statusCode}`);
        }
        const eventData = await restOperation.body.json();

        if (isMounted) {
          // Sort events alphabetically by name
          eventData.sort((a, b) => (a.name > b.name) ? 1 : -1);
          setEvents(eventData);
        }
      } catch (err) {
        console.error('Error fetching events for broadcast:', err);
        if (isMounted) {
          setError(`Could not load events: ${err.message || 'Unknown error'}`);
        }
      }
    };
    fetchEvents();
    // Cleanup function to avoid state updates on unmounted component
    return () => { isMounted = false; };
  }, []); // Empty dependency array means run once on mount

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEventId) {
      setError('Please select an event.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    setSuccessMessage(null); // Clear previous success message

    try {
      // --- Get Auth Token ---
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken?.toString();
      if (!idToken) throw new Error('User session or ID token not found.');
      // --- End Auth Token ---

      // Use the 'post' function with manual header
      const restOperation = await post({
        apiName: 'eventApi',
        path: '/events/broadcast',
        options: {
          headers: { // Add header
              Authorization: `Bearer ${idToken}`
          },
          body: {
            eventId: selectedEventId,
            subject,
            message
          }
        }
      }).response;

      // Check status code before parsing JSON
      if (restOperation.statusCode !== 200) {
          const errorBody = await restOperation.body.json();
          throw new Error(errorBody?.message || `API returned status ${restOperation.statusCode}`);
      }
      const response = await restOperation.body.json();

      setSuccessMessage(response.message || 'Broadcast sent successfully!');
      // Clear subject and message after successful broadcast
      setSubject('');
      setMessage('');

    } catch (err) {
      console.error('Broadcast error:', err);
      // Set user-friendly error message
      setError(`Broadcast failed: ${err.message || 'Please check details and try again.'}`);
    } finally {
      setIsSubmitting(false); // Reset submitting state
    }
  };

  return (
    <form onSubmit={handleSubmit} style={formStyle}>
      {/* Event Selection Dropdown */}
      <label htmlFor="eventSelect" style={labelStyle}>Select Event:</label>
      <select
        id="eventSelect"
        value={selectedEventId}
        onChange={e => setSelectedEventId(e.target.value)}
        style={inputStyle}
        required
        disabled={events.length === 0} // Disable if no events loaded
      >
        <option value="" disabled>-- Select an event --</option>
        {/* Render options only if events have loaded */}
        {events.map(event => (
          <option key={event.id} value={event.id}>
            {event.name} ({event.date ? new Date(event.date).toLocaleDateString() : 'No Date'})
          </option>
        ))}
      </select>

      {/* Email Subject */}
      <label htmlFor="subject" style={labelStyle}>Subject:</label>
      <input
        id="subject"
        type="text"
        placeholder="Email subject line"
        value={subject}
        onChange={e => setSubject(e.target.value)}
        style={inputStyle}
        required
      />

      {/* Email Message Body */}
      <label htmlFor="message" style={labelStyle}>Message:</label>
      <textarea
        id="message"
        placeholder="Enter the message for all registered attendees..."
        value={message}
        onChange={e => setMessage(e.target.value)}
        style={inputStyle}
        rows="6"
        required
      />

      {/* Submit Button */}
      <button type="submit" disabled={isSubmitting || events.length === 0} style={isSubmitting ? disabledButtonStyle : buttonStyle}>
        {isSubmitting ? 'Sending Broadcast...' : 'Send Broadcast Email'}
      </button>

      {/* Display error or success messages */}
      {error && <p style={errorStyle}>{error}</p>}
      {successMessage && <p style={successStyle}>{successMessage}</p>}
    </form>
  );
};

export default AdminBroadcast;