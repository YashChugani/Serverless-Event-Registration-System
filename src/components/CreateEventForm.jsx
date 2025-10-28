import React, { useState, useRef } from 'react';
import { post } from 'aws-amplify/api';        // Corrected API import
import { uploadData } from 'aws-amplify/storage'; // Corrected Storage import
import { fetchAuthSession } from 'aws-amplify/auth'; // Import fetchAuthSession

// Basic styling for form elements
const formStyle = { display: 'flex', flexDirection: 'column', gap: '15px' };
const inputStyle = { padding: '10px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '1rem' };
const labelStyle = { marginBottom: '-10px', fontWeight: 'bold', fontSize: '0.9rem' };
const buttonStyle = { padding: '12px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold' };
const disabledButtonStyle = { ...buttonStyle, backgroundColor: '#a0a0a0', cursor: 'not-allowed' };
const errorStyle = { color: 'red', marginTop: '10px', fontWeight: 'bold' };

// CreateEventForm component definition
const CreateEventForm = () => {
    // State for form data, file, loading status, and errors
    const [formData, setFormData] = useState({ name: '', description: '', date: '', totalSeats: 50, location: '', category: 'Tech' }); // Add location and category
    const [file, setFile] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null); // Ref to reset file input

    // Handle changes in text inputs and textareas
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    // Handle file input changes
    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        setFile(selectedFile || null); // Ensure file is null if selection is cancelled
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault(); // Prevent default form submission
        if (!file) {
            setError('Please upload an event image.');
            return;
        }
        if (Number(formData.totalSeats) <= 0) { // Check if seats are positive
            setError('Total seats must be greater than zero.');
            return;
        }

        setIsSubmitting(true);
        setError(null); // Clear previous errors

        try {
            // --- Get Auth Token ---
            const session = await fetchAuthSession();
            const idToken = session.tokens?.idToken?.toString();
            if (!idToken) {
                throw new Error('User session or ID token not found.');
            }
            // --- End Auth Token ---

            // 1. Upload image to S3
            const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`; // Sanitize filename slightly
            // uploadData doesn't typically need auth if level is public
            const uploadResult = await uploadData({
                key: fileName,
                data: file,
                options: {
                    contentType: file.type,
                    level: 'public', // Make the image publicly accessible
                }
            }).result;
            const s3Key = uploadResult.key; // Get the key (file path) in S3

            // 2. Create event data payload
            const eventData = {
                ...formData,
                totalSeats: Number(formData.totalSeats), // Ensure totalSeats is a number
                imageUrl: s3Key // Store the S3 key
            };

            // 3. Call the API to create the event with manual header
            const restOperation = await post({
                apiName: 'eventApi',
                path: '/events',
                options: {
                    body: eventData,
                    headers: { // Add header
                        Authorization: `Bearer ${idToken}`
                    }
                }
            }).response;

            // Check status code for success (expecting 201 Created)
            if (restOperation.statusCode !== 201) {
                let errorMsg = `API returned status ${restOperation.statusCode}`;
                try {
                    const errorBody = await restOperation.body.json();
                    errorMsg = errorBody?.message || errorMsg;
                } catch (e) { console.error("Could not parse error body:", e); }
                throw new Error(errorMsg);
            }
            // Optionally process the response body if needed
            await restOperation.body.json();

            // Success: Show alert, reset form and file input
            alert('Event created successfully!');
            setFormData({ name: '', description: '', date: '', totalSeats: 50 }); // Reset form fields
            setFile(null); // Clear file state
            if (fileInputRef.current) {
                fileInputRef.current.value = ''; // Reset the file input visually
            }

        } catch (err) {
            console.error('Error creating event:', err);
            // Set a user-friendly error message
            setError(`Error creating event: ${err.message || 'Please check details and try again.'}`);
        } finally {
            setIsSubmitting(false); // Reset submitting state
        }
    };

    return (
        <form onSubmit={handleSubmit} style={formStyle}>
            {/* Event Name */}
            <label htmlFor="name" style={labelStyle}>Event Name:</label>
            <input id="name" name="name" placeholder="Enter event name" onChange={handleChange} value={formData.name} style={inputStyle} required />

            {/* Description */}
            <label htmlFor="description" style={labelStyle}>Description:</label>
            <textarea id="description" name="description" placeholder="Enter event description" onChange={handleChange} value={formData.description} style={inputStyle} rows="4" required />

            {/* Date */}
            <label htmlFor="date" style={labelStyle}>Date:</label>
            <input id="date" name="date" type="date" onChange={handleChange} value={formData.date} style={inputStyle} required />

            {/* Total Seats */}
            <label htmlFor="totalSeats" style={labelStyle}>Total Seats:</label>
            <input id="totalSeats" name="totalSeats" type="number" min="1" placeholder="Number of seats" onChange={handleChange} value={formData.totalSeats} style={inputStyle} required />

            {/* Location Input */}
            <label htmlFor="location" style={labelStyle}>Location:</label>
            <input id="location" name="location" placeholder="e.g., 'Online' or 'Main Auditorium'" onChange={handleChange} value={formData.location} style={inputStyle} required />

            {/* Category Dropdown */}
            <label htmlFor="category" style={labelStyle}>Category:</label>
            <select id="category" name="category" onChange={handleChange} value={formData.category} style={inputStyle} required>
                <option value="Tech">Tech</option>
                <option value="Music">Music</option>
                <option value="Workshop">Workshop</option>
                <option value="Social">Social</option>
                <option value="Other">Other</option>
            </select>

            {/* Event Image Upload */}
            <label htmlFor="image" style={labelStyle}>Event Image:</label>
            <input id="image" type="file" accept="image/*" onChange={handleFileChange} style={inputStyle} ref={fileInputRef} required />

            {/* Submit Button */}
            <button type="submit" disabled={isSubmitting} style={isSubmitting ? disabledButtonStyle : buttonStyle}>
                {isSubmitting ? 'Creating Event...' : 'Create Event'}
            </button>

            {/* Display error message if submission fails */}
            {error && <p style={errorStyle}>{error}</p>}
        </form>
    );
};

export default CreateEventForm;