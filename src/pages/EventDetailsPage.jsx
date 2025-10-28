import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { get, post } from 'aws-amplify/api'; // Corrected API import
import { getUrl } from 'aws-amplify/storage'; // Corrected Storage import
import { fetchAuthSession } from 'aws-amplify/auth'; // Import fetchAuthSession

// Basic styling
const containerStyle = { padding: '30px', maxWidth: '900px', margin: '20px auto', backgroundColor: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderRadius: '8px' };
const imgContainerStyle = { width: '100%', height: '350px', overflow: 'hidden', borderRadius: '8px 8px 0 0', backgroundColor: '#eee', marginBottom: '20px' };
const imgStyle = { width: '100%', height: '100%', objectFit: 'cover' };
const contentStyle = { padding: '20px' };
const buttonStyle = { padding: '12px 20px', fontSize: '1rem', cursor: 'pointer', borderRadius: '5px', border: 'none', color: 'white', fontWeight: 'bold', marginRight: '10px', transition: 'background-color 0.2s ease' };
const registerButtonStyle = { ...buttonStyle, backgroundColor: '#007bff' };
const waitlistButtonStyle = { ...buttonStyle, backgroundColor: '#ffc107', color: '#111' }; // Orange for waitlist
const disabledButtonStyle = { ...buttonStyle, backgroundColor: '#a0a0a0', cursor: 'not-allowed' };
const statusBadgeStyle = { display: 'inline-block', padding: '8px 15px', borderRadius: '15px', fontWeight: 'bold', color: 'white', fontSize: '1rem' };
const registeredBadgeStyle = { ...statusBadgeStyle, backgroundColor: '#28a745' }; // Green
const waitlistedBadgeStyle = { ...statusBadgeStyle, backgroundColor: '#ffc107', color: '#111' }; // Orange
const errorStyle = { color: 'red', marginTop: '15px', fontWeight: 'bold' };

const EventDetailsPage = () => {
    const { eventId } = useParams();

    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [imageUrl, setImageUrl] = useState(null);
    const [regStatus, setRegStatus] = useState(null);
    const [userRegistrationId, setUserRegistrationId] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);

    // Function to fetch event details and user registration status
    const fetchEventAndStatus = useCallback(async () => {
        if (!eventId) return;
        setError(null);

        try {
            // --- Get Auth Token ---
            const session = await fetchAuthSession();
            const idToken = session.tokens?.idToken?.toString();
            if (!idToken) {
                throw new Error('User session or ID token not found.');
            }
            const authHeader = { Authorization: `Bearer ${idToken}` };
            // --- End Auth Token ---

            // Fetch both event details and user registrations in parallel
            const [eventsOperation, regsOperation] = await Promise.all([
                get({
                    apiName: 'eventApi',
                    path: '/events',
                    options: { headers: authHeader } // Add header
                }).response,
                get({
                    apiName: 'eventApi',
                    path: '/registrations',
                    options: { headers: authHeader } // Add header
                }).response
            ]);

            if (eventsOperation.statusCode !== 200) {
                const body = await eventsOperation.body.json();
                throw new Error(body?.message || 'Failed to fetch events');
            }
            if (regsOperation.statusCode !== 200) {
                const body = await regsOperation.body.json();
                throw new Error(body?.message || 'Failed to fetch registrations');
            }

            const [allEventsData, myRegs] = await Promise.all([
                eventsOperation.body.json(),
                regsOperation.body.json()
            ]);

            const currentEvent = allEventsData.find(e => e.id === eventId);

            if (!currentEvent) {
                setError('Event not found.');
                setEvent(null);
                setLoading(false);
                return;
            }
            setEvent(currentEvent);

            // Fetch image URL
            if (currentEvent.imageUrl && (!imageUrl || event?.id !== currentEvent.id)) {
                try {
                    // getUrl doesn't typically need auth if level is public
                    const getUrlResult = await getUrl({ key: currentEvent.imageUrl, options: { level: 'public', validateObjectExistence: true } });
                    setImageUrl(getUrlResult.url.toString());
                } catch (imgErr) {
                    console.error("Error fetching image URL:", imgErr);
                    setImageUrl('https://via.placeholder.com/800x350.png?text=Image+Error');
                }
            } else if (!currentEvent.imageUrl) {
                setImageUrl('https://via.placeholder.com/800x350.png?text=No+Image');
            }

            // Find registration status for THIS event
            const thisReg = myRegs.find(r => r.eventId === eventId);
            if (thisReg) {
                setRegStatus(thisReg.status);
                setUserRegistrationId(thisReg.id);
            } else {
                setRegStatus(null);
                setUserRegistrationId(null);
            }
        } catch (err) {
            console.error('Error fetching data:', err);
            setError(`Failed to load event details: ${err.message || 'Unknown error'}`);
            setEvent(null);
        } finally {
            // Only set loading to false on the initial load attempt
            if (loading) setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [eventId, loading]); // Adjusted dependencies

    useEffect(() => {
        setLoading(true); // Ensure loading is true when eventId changes
        fetchEventAndStatus();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [eventId]); // Run only when eventId changes

    // Handler for the register/join waitlist button
    const handleRegister = async () => {
        if (!eventId) return;
        setIsSubmitting(true);
        setError(null);
        try {
            // --- Get Auth Token ---
            const session = await fetchAuthSession();
            const idToken = session.tokens?.idToken?.toString();
            if (!idToken) {
                throw new Error('User session or ID token not found.');
            }
            // --- End Auth Token ---

            const restOperation = await post({
                apiName: 'eventApi',
                path: '/events/register',
                options: {
                    body: { eventId: eventId },
                    headers: { // Add header
                        Authorization: `Bearer ${idToken}`
                    }
                }
            }).response;

            if (restOperation.statusCode !== 200 && restOperation.statusCode !== 201) {
                const errorBody = await restOperation.body.json();
                throw new Error(errorBody?.message || `API returned status ${restOperation.statusCode}`);
            }
            const response = await restOperation.body.json();

            setRegStatus(response.status);
            setUserRegistrationId(response.registrationId);
            alert(response.message);
            // Manually update seat count to avoid full refetch
            setEvent(prev => prev ? { ...prev, seatsAvailable: prev.seatsAvailable - (response.status === 'REGISTERED' ? 1 : 0) } : null);

        } catch (err) {
            console.error('Registration/Waitlist error:', err);
            setError(`Error: ${err.message || 'Could not complete request.'}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <h2 style={containerStyle}>Loading event details...</h2>;
    if (!event && !error) return <h2 style={containerStyle}>Event not found.</h2>;
    if (!event && error) return <h2 style={{ ...containerStyle, color: 'red' }}>{error}</h2>;

    return (
        <div style={containerStyle}>
            {/* Ensure event is not null before accessing properties */}
            {event && (
                <>
                    <div style={imgContainerStyle}>
                        <img
                            src={imageUrl || 'https://via.placeholder.com/800x350.png?text=Loading...'}
                            alt={event.name}
                            style={imgStyle}
                            onError={(e) => {
                                if (e.target.src !== 'https://via.placeholder.com/800x350.png?text=Image+Error') {
                                    e.target.src = 'https://via.placeholder.com/800x350.png?text=Image+Error';
                                }
                            }}
                        />
                    </div>
                    <div style={contentStyle}>
                        <h1>{event.name}</h1>
                        <p><strong>Date:</strong> {event.date ? new Date(event.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'Date TBD'}</p>
                        {/* LINE FOR LOCATION */}
                        <p><strong>Location:</strong> {event.location || 'No location set'}</p>

                        {/* LINE FOR CATEGORY */}
                        <p><strong>Category:</strong> {event.category || 'N/A'}</p>

                        <p>{event.description}</p>
                        
                        <h3>
                            Seats Available: {event.seatsAvailable ?? 'N/A'} / {event.totalSeats ?? 'N/A'}
                        </h3>
                        {regStatus ? (
                            <p>
                                Your Status: {' '}
                                <span style={regStatus === 'REGISTERED' ? registeredBadgeStyle : waitlistedBadgeStyle}>
                                    {regStatus}
                                </span>
                            </p>
                        ) : (
                            <button
                                onClick={handleRegister}
                                disabled={isSubmitting || event.seatsAvailable === undefined}
                                style={isSubmitting ? disabledButtonStyle : (Number(event.seatsAvailable) > 0 ? registerButtonStyle : waitlistButtonStyle)}
                            >
                                {isSubmitting ? 'Processing...' : (Number(event.seatsAvailable) > 0 ? 'Register Now' : 'Join Waitlist')}
                            </button>
                        )}
                        {/* Display error only if an error exists and not loading */}
                        {error && !loading && <p style={errorStyle}>{error}</p>}
                    </div>
                </>
            )}
        </div>
    );
};

export default EventDetailsPage;