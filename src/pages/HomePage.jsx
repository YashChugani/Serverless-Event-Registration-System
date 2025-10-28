import React, { useState, useEffect } from 'react';
import { get } from 'aws-amplify/api';
import { fetchAuthSession } from 'aws-amplify/auth'; // Import fetchAuthSession
import EventCard from '../components/EventCard';

// Styling
const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '20px',
    padding: '20px',
};

const containerStyle = {
    padding: '20px',
    maxWidth: '1200px',
    margin: '0 auto',
};

const HomePage = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filterCategory, setFilterCategory] = useState('All');

    useEffect(() => {
        fetchEvents();
    }, []);

    const fetchEvents = async () => {
        try {
            setLoading(true);
            setError(null);
            const apiName = 'eventApi';
            const path = '/events';

            // --- START MANUAL TOKEN ATTACHMENT ---
            // 1. Fetch the current session's ID token
            const session = await fetchAuthSession();
            // Use idToken for Cognito User Pool Authorizer
            const idToken = session.tokens?.idToken?.toString();

            if (!idToken) {
                // Handle case where user might be signed out or session expired
                throw new Error('User session or ID token not found. Please sign in again.');
            }
            console.log("Using ID Token:", idToken.substring(0, 30) + "..."); // Log truncated token

            // 2. Make the API call with the token in headers
            const restOperation = await get({
                apiName,
                path,
                options: {
                    headers: {
                        Authorization: `Bearer ${idToken}` // Explicitly add the ID token
                    }
                    // No authorizationMode needed here
                }
            }).response;
            // --- END MANUAL TOKEN ATTACHMENT ---

            // Check for successful HTTP status
            if (restOperation.statusCode !== 200) {
                let errorMsg = `API returned status ${restOperation.statusCode}`;
                try {
                    const errorBody = await restOperation.body.json();
                    errorMsg = errorBody?.message || errorMsg;
                } catch (e) { console.error("Could not parse error body:", e); }
                throw new Error(errorMsg);
            }

            // Parse the successful response body
            const response = await restOperation.body.json();

            // Sort events by date (ascending)
            response.sort((a, b) => new Date(a.date) - new Date(b.date));
            setEvents(response);

        } catch (err) {
            console.error('Error fetching events:', err);
            // Set a user-friendly error message
            setError(`Failed to load events: ${err.message || 'Please check connection or try again later.'}`);
        } finally {
            setLoading(false);
        }
    };

    // Render loading state
    if (loading) return <h2 style={containerStyle}>Loading events...</h2>;

    // Render error message
    if (error) return <h2 style={{ ...containerStyle, color: 'red' }}>{error}</h2>;

    // Render events list or "no events" message
    return (
        <div style={containerStyle}>
            <h1>Upcoming Events</h1>
            <div style={{ marginBottom: '20px' }}>
                <label htmlFor="categoryFilter" style={{ fontWeight: 'bold', marginRight: '10px' }}>Filter by Category:</label>
                <select
                    id="categoryFilter"
                    style={{ padding: '8px', fontSize: '1rem' }}
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                >
                    <option value="All">All</option>
                    <option value="Tech">Tech</option>
                    <option value="Music">Music</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Social">Social</option>
                    <option value="Other">Other</option>
                </select>
            </div>
            <div style={gridStyle}>
                {events.length > 0 ? (
                    events
                        .filter(event => filterCategory === 'All' || event.category === filterCategory)
                        .map(event => (
                            <EventCard key={event.id} event={event} />
                        ))
                ) : (
                    <p>No events scheduled. Check back soon!</p>
                )}
            </div>
        </div>
    );
};

export default HomePage;