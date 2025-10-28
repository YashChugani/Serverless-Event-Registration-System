// import React from 'react';
// import { useAuthenticator } from '@aws-amplify/ui-react';
// import { Link } from 'react-router-dom'; // Consider NavLink for active styles

// // Basic styling for the NavBar
// const navStyle = {
//   display: 'flex',
//   justifyContent: 'space-between',
//   alignItems: 'center',
//   padding: '1rem 2rem',
//   background: '#232f3e', // AWS dark blue color
//   color: 'white',
//   boxShadow: '0 2px 4px rgba(0,0,0,0.2)', // Subtle shadow
// };

// const linkStyle = {
//   color: 'white',
//   textDecoration: 'none',
//   margin: '0 10px',
//   fontWeight: 'bold',
//   padding: '5px 0', // Add padding for better click area
//   borderBottom: '2px solid transparent', // For potential hover effect
//   transition: 'border-bottom 0.2s ease',
// };

// // Example active style (if using NavLink from react-router-dom)
// // const activeLinkStyle = {
// //   borderBottom: '2px solid #ff9900',
// // };

// const buttonStyle = {
//   marginLeft: '20px',
//   backgroundColor: '#ff9900', // AWS orange color
//   color: '#111',
//   border: 'none',
//   padding: '8px 12px',
//   borderRadius: '4px',
//   cursor: 'pointer',
//   fontWeight: 'bold',
//   transition: 'background-color 0.2s ease',
// };

// // NavBar component definition - Accepts user prop passed down from App.jsx
// const NavBar = ({ isAdmin, user }) => {
//   // Only need signOut now from the hook
//   const { signOut } = useAuthenticator((context) => [context.signOut]);

//   return (
//     <nav style={navStyle}>
//       {/* Left side links */}
//       <div>
//         <Link to="/" style={linkStyle}
//            // Add activeStyle={activeLinkStyle} if using NavLink
//         >Home</Link>
//         {/* Corrected path to match API and App.jsx route */}
//         <Link to="/registrations" style={linkStyle}>My Registrations</Link>
//         {/* Conditionally render Admin link */}
//         {isAdmin && <Link to="/admin" style={linkStyle}>Admin</Link>}
//       </div>

//       {/* Right side user info and sign out */}
//       <div>
//         {/* Use the passed user prop */}
//         <span style={{ marginRight: '10px' }}>Hello, {user?.attributes?.email || 'User'}</span>
//         <button
//           onClick={signOut}
//           style={buttonStyle}
//           // Basic hover effect for button
//           onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#e68a00'}
//           onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#ff9900'}
//         >Sign Out</button>
//       </div>
//     </nav>
//   );
// };

// export default NavBar;

import React from 'react';
import { useAuthenticator } from '@aws-amplify/ui-react';
import { Link } from 'react-router-dom';

// Basic styling for the NavBar
const navStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '1rem 2rem',
  background: '#232f3e', // AWS dark blue color
  color: 'white',
  boxShadow: '0 2px 4px rgba(0,0,0,0.2)', // Subtle shadow
};

const linkStyle = {
  color: 'white',
  textDecoration: 'none',
  margin: '0 10px',
  fontWeight: 'bold',
  padding: '5px 0', // Add padding for better click area
  borderBottom: '2px solid transparent', // For potential hover effect
  transition: 'border-bottom 0.2s ease',
};

const buttonStyle = {
  marginLeft: '20px',
  backgroundColor: '#ff9900', // AWS orange color
  color: '#111',
  border: 'none',
  padding: '8px 12px',
  borderRadius: '4px',
  cursor: 'pointer',
  fontWeight: 'bold',
  transition: 'background-color 0.2s ease',
};

// Accept userEmail prop instead of the whole user object
const NavBar = ({ isAdmin, userEmail }) => { // <-- MODIFY PROPS HERE
  // Only need signOut from the hook
  const { signOut } = useAuthenticator((context) => [context.signOut]);

  return (
    <nav style={navStyle}>
      {/* Left side links */}
      <div>
        <Link to="/" style={linkStyle}>Home</Link>
        <Link to="/registrations" style={linkStyle}>My Registrations</Link>
        {/* Conditionally render Admin link */}
        {isAdmin && <Link to="/admin" style={linkStyle}>Admin</Link>}
      </div>

      {/* Right side user info and sign out */}
      <div>
        {/* Use the passed userEmail prop */}
        <span style={{ marginRight: '10px' }}>Hello, {userEmail || 'User'}</span> {/* // <-- MODIFY THIS LINE */}
        <button
          onClick={signOut}
          style={buttonStyle}
          // Basic hover effect for button
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#e68a00'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#ff9900'}
        >Sign Out</button>
      </div>
    </nav>
  );
};

export default NavBar;