// import React from 'react';
// import CreateEventForm from '../components/CreateEventForm';
// import AdminBroadcast from '../components/AdminBroadcast';
// // Import component for listing events to delete (to be created or simplified)
// // import AdminEventList from '../components/AdminEventList';

// // Styling for the admin page layout
// const adminContainerStyle = {
//   padding: '20px',
//   maxWidth: '1200px',
//   margin: '20px auto',
// };

// const columnsContainerStyle = {
//   display: 'flex',
//   flexWrap: 'wrap', // Allow columns to wrap on smaller screens
//   gap: '30px', // Space between columns
//   marginTop: '20px',
// };

// const columnStyle = {
//   flex: '1 1 400px', // Allow columns to grow, shrink, with a base width
//   minWidth: '300px', // Ensure columns don't get too narrow
//   padding: '20px',
//   border: '1px solid #ddd',
//   borderRadius: '8px',
//   backgroundColor: '#fff',
//   boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
// };

// // AdminPage component definition
// const AdminPage = () => {
//   return (
//     <div style={adminContainerStyle}>
//       <h1>Admin Dashboard</h1>

//       {/* Container for the columns */}
//       <div style={columnsContainerStyle}>

//         {/* Column 1: Create Event */}
//         <div style={columnStyle}>
//           <h2>Create New Event</h2>
//           <CreateEventForm />
//         </div>

//         {/* Column 2: Broadcast Email */}
//         <div style={columnStyle}>
//           <h2>Broadcast Email to Attendees</h2>
//           <AdminBroadcast />
//         </div>

//         {/* Column 3: Manage Events (Placeholder for future features like delete/edit) */}
//         {/*
//         <div style={columnStyle}>
//           <h2>Manage Events</h2>
//           <p>(Placeholder: List events with edit/delete options)</p>
//           {/* Consider adding AdminEventList component here later */}
//         {/*</div>
//         */}

//       </div>
//     </div>
//   );
// };

// export default AdminPage;

import React from 'react';
import CreateEventForm from '../components/CreateEventForm';
import AdminBroadcast from '../components/AdminBroadcast';
import AdminEventList from '../components/AdminEventList'; 

// Styling for the admin page layout
const adminContainerStyle = {
  padding: '20px',
  maxWidth: '1200px',
  margin: '20px auto',
};

const columnsContainerStyle = {
  display: 'flex',
  flexWrap: 'wrap', // Allow columns to wrap on smaller screens
  gap: '30px', // Space between columns
  marginTop: '20px',
};

const columnStyle = {
  flex: '1 1 400px', // Allow columns to grow, shrink, with a base width
  minWidth: '300px', // Ensure columns don't get too narrow
  padding: '20px',
  border: '1px solid #ddd',
  borderRadius: '8px',
  backgroundColor: '#fff',
  boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
  // Ensure columns can grow if content is large
  display: 'flex',
  flexDirection: 'column',
  gap: '20px', // Space content within the column
};

// AdminPage component definition
const AdminPage = () => {
  return (
    <div style={adminContainerStyle}>
      <h1>Admin Dashboard</h1>

      {/* Container for the columns */}
      <div style={columnsContainerStyle}>

        {/* Column 1: Create & Broadcast */}
        <div style={columnStyle}>
          <h2>Create New Event</h2>
          <CreateEventForm />
          
          <hr style={{border: 0, borderTop: '1px solid #eee', margin: '20px 0'}} />

          <h2>Broadcast Email to Attendees</h2>
          <AdminBroadcast />
        </div>

        {/* Column 2: Manage Events (NEW) */}
        <div style={columnStyle}>
          <h2>Manage Existing Events</h2>
          {/* Add the new component here */}
          <AdminEventList />
        </div>

      </div>
    </div>
  );
};

export default AdminPage;