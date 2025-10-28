import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getUrl } from 'aws-amplify/storage'; // Correct import

// Styling for the card
const cardStyle = {
    border: '1px solid #ddd',
    borderRadius: '8px',
    boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
    overflow: 'hidden',
    textDecoration: 'none',
    color: 'inherit',
    display: 'flex',
    flexDirection: 'column',
    transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out', // Added box-shadow transition
    backgroundColor: 'white',
    height: '100%', // Ensure cards fill grid cell height
};

const cardHoverStyle = {
    transform: 'translateY(-5px)',
    boxShadow: '0 8px 15px rgba(0,0,0,0.15)',
};

const imgStyle = {
    width: '100%',
    height: '180px',
    objectFit: 'cover',
    backgroundColor: '#eee',
    borderBottom: '1px solid #ddd',
};

const contentStyle = {
    padding: '16px',
    flexGrow: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
};

const titleStyle = {
    marginTop: 0,
    marginBottom: '8px',
    fontSize: '1.2em',
    fontWeight: 'bold', // Make title bold
};

const dateStyle = {
    color: '#555',
    fontSize: '0.9em',
    marginBottom: '16px',
};

const statusStyle = {
    fontWeight: 'bold',
    marginTop: 'auto', // Push to bottom
    fontSize: '0.9em', // Slightly smaller status text
};

const EventCard = ({ event }) => {
    const [imageUrl, setImageUrl] = useState(null);
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
        let isMounted = true;
        const fetchImage = async () => {
            // Reset image URL when event changes
            if (isMounted) setImageUrl(null);

            if (event.imageUrl) {
                try {
                    const getUrlResult = await getUrl({
                        key: event.imageUrl,
                        options: {
                            level: 'public',
                            validateObjectExistence: true, // Optional: Check if object exists before generating URL
                            expiresIn: 3600 // Optional: URL expiry time in seconds (adjust as needed)
                        }
                    });
                    if (isMounted) {
                        setImageUrl(getUrlResult.url.toString());
                    }
                } catch (error) {
                    console.error(`Error fetching image URL for key ${event.imageUrl}:`, error);
                    if (isMounted) {
                        setImageUrl('https://via.placeholder.com/300x180.png?text=Image+Error');
                    }
                }
            } else {
                if (isMounted) {
                    setImageUrl('https://via.placeholder.com/300x180.png?text=No+Image');
                }
            }
        };

        fetchImage();

        // Cleanup function to avoid state updates if component unmounts during async operation
        return () => { isMounted = false; };
    }, [event.imageUrl]); // Re-run effect only if the image key changes

    const getStatusColor = () => {
        const seats = Number(event.seatsAvailable); // Ensure it's a number
        const totalSeats = Number(event.totalSeats);
        if (isNaN(seats) || isNaN(totalSeats)) return '#555'; // Default color if data missing
        if (seats <= 0) return 'red';
        if (totalSeats > 0 && seats < totalSeats * 0.2) return 'orange'; // Low seats warning (check totalSeats > 0)
        return 'green';
    };

    return (
        // Link navigates to the detailed view of the event
        <Link
            to={`/event/${event.id}`}
            style={{ ...cardStyle, ...(isHovered ? cardHoverStyle : {}) }} // Apply hover effect
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Event Image */}
            <img
                src={imageUrl || 'https://via.placeholder.com/300x180.png?text=Loading...'} // Placeholder while loading/no image
                alt={event.name || 'Event image'}
                style={imgStyle}
                // Basic image error handling
                onError={(e) => {
                    // Prevent infinite loop if the error placeholder itself fails
                    if (e.target.src !== 'https://via.placeholder.com/300x180.png?text=Image+Error') {
                        e.target.src = 'https://via.placeholder.com/300x180.png?text=Image+Error';
                    }
                }}
            />
            {/* Event Information */}
            <div style={contentStyle}>
                <div>
                    <h3 style={titleStyle}>{event.name || 'Untitled Event'}</h3>
                    <p style={dateStyle}>
                        {/* Format date nicely */}
                        {event.date ? new Date(event.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'Date TBD'}
                    </p>
                    {/* LINE FOR LOCATION */}
                    <p style={{ ...dateStyle, marginTop: '-10px', fontWeight: 'bold' }}>{event.location || 'No location set'}</p>

                    {/* LINE FOR CATEGORY */}
                    <p style={{ ...dateStyle, fontStyle: 'italic', marginTop: '-10px' }}>{event.category}</p>
                </div>
                {/* Event Status */}
                <p style={{ ...statusStyle, color: getStatusColor() }}>
                    {Number(event.seatsAvailable) > 0
                        ? `${event.seatsAvailable} seat${Number(event.seatsAvailable) !== 1 ? 's' : ''} left`
                        : 'Event Full'}
                    {' / '} {event.totalSeats ?? '?'} total
                </p>
            </div>
        </Link>
    );
};

export default EventCard;