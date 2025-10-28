// import React, { useState, useEffect } from 'react';
// import { Routes, Route } from 'react-router-dom';
// import { Authenticator, useAuthenticator, View } from '@aws-amplify/ui-react';
// import { fetchAuthSession } from 'aws-amplify/auth'; // Correct way to get session
// import NavBar from './components/NavBar';
// import HomePage from './pages/HomePage';
// import EventDetailsPage from './pages/EventDetailsPage';
// import MyRegistrationsPage from './pages/MyRegistrationsPage';
// import AdminPage from './pages/AdminPage';

// // Main App component
// function App() {
//   return (
//     <Authenticator.Provider>
//       <View>
//         <Authenticator hideSignUp={false} loginMechanisms={['email']}>
//           {/* Renders content only when authenticated */}
//           <AuthenticatedAppContent />
//         </Authenticator>
//       </View>
//     </Authenticator.Provider>
//   );
// }

// // Authenticated content component
// const AuthenticatedAppContent = () => {
//   // Get user from context (needed for email display in NavBar)
//   const { user } = useAuthenticator((context) => [context.user]);
//   const [isAdmin, setIsAdmin] = useState(false); // State to hold admin status
//   const [isLoadingGroups, setIsLoadingGroups] = useState(true); // Loading state

//   // Use useEffect to fetch session and determine admin status reliably
//   useEffect(() => {
//     const checkAdminStatus = async () => {
//       setIsLoadingGroups(true); // Start loading
//       try {
//         const session = await fetchAuthSession();
//         // Access groups from the ID token payload
//         const groups = session.tokens?.idToken?.payload?.['cognito:groups'] || [];
//         console.log("User Groups:", groups); // Log groups for debugging
//         setIsAdmin(Array.isArray(groups) && groups.includes('Admins'));
//       } catch (error) {
//         console.error("Error fetching auth session or groups:", error);
//         setIsAdmin(false); // Default to false on error
//       } finally {
//         setIsLoadingGroups(false); // Finish loading
//       }
//     };

//     checkAdminStatus();
//   }, []); // Empty dependency array means run once on mount

//   // Show a loading indicator while checking groups
//   if (isLoadingGroups) {
//     return <div style={{ padding: '20px', textAlign: 'center', fontSize: '1.2em' }}>Loading user permissions...</div>;
//   }

//   return (
//     <>
//       {/* Pass user object and isAdmin status to NavBar */}
//       <NavBar isAdmin={isAdmin} user={user} />
//       <Routes>
//         <Route path="/" element={<HomePage />} />
//         <Route path="/event/:eventId" element={<EventDetailsPage />} />
//         {/* Corrected path based on previous discussion */}
//         <Route path="/registrations" element={<MyRegistrationsPage />} />

//         {/* Admin route */}
//         {isAdmin && <Route path="/admin" element={<AdminPage />} />}
//         {!isAdmin && <Route path="/admin" element={<HomePage />} />} {/* Redirect non-admins */}

//         {/* Catch-all route (optional) */}
//         <Route path="*" element={<HomePage />} />
//       </Routes>
//     </>
//   );
// };

// export default App;

import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Authenticator, useAuthenticator, View } from '@aws-amplify/ui-react';
import { fetchAuthSession } from 'aws-amplify/auth';
import NavBar from './components/NavBar';
import HomePage from './pages/HomePage';
import EventDetailsPage from './pages/EventDetailsPage';
import MyRegistrationsPage from './pages/MyRegistrationsPage';
import AdminPage from './pages/AdminPage';

// Main App component
function App() {
  return (
    <Authenticator.Provider>
      <View>
        <Authenticator hideSignUp={false} loginMechanisms={['email']}>
          {/* Renders content only when authenticated */}
          <AuthenticatedAppContent />
        </Authenticator>
      </View>
    </Authenticator.Provider>
  );
}

// Authenticated content component
const AuthenticatedAppContent = () => {
  // Get user from context (still needed for signOut in NavBar)
  const { user } = useAuthenticator((context) => [context.user]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoadingGroups, setIsLoadingGroups] = useState(true);
  const [userEmail, setUserEmail] = useState(''); 

  // Use useEffect to fetch session and determine admin status reliably
  useEffect(() => {
    const checkAdminStatus = async () => {
      setIsLoadingGroups(true);
      try {
        const session = await fetchAuthSession();
        // Access groups from the ID token payload
        const groups = session.tokens?.idToken?.payload?.['cognito:groups'] || [];
        // Access email from the ID token payload
        const email = session.tokens?.idToken?.payload?.['email'] || ''; 

        console.log("User Groups:", groups);
        setIsAdmin(Array.isArray(groups) && groups.includes('Admins'));
        setUserEmail(email); // <-- SET EMAIL STATE
      } catch (error) {
        console.error("Error fetching auth session or groups:", error);
        setIsAdmin(false);
        setUserEmail(''); // Set empty on error
      } finally {
        setIsLoadingGroups(false);
      }
    };

    checkAdminStatus();
  }, []); // Empty dependency array means run once on mount

  // Show a loading indicator while checking groups
  if (isLoadingGroups) {
    return <div style={{ padding: '20px', textAlign: 'center', fontSize: '1.2em' }}>Loading user permissions...</div>;
  }

  return (
    <>
      {/* Pass userEmail prop to NavBar */}
      <NavBar isAdmin={isAdmin} userEmail={userEmail} />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/event/:eventId" element={<EventDetailsPage />} />
        <Route path="/registrations" element={<MyRegistrationsPage />} />
        {/* Admin route */}
        {isAdmin && <Route path="/admin" element={<AdminPage />} />}
        {!isAdmin && <Route path="/admin" element={<HomePage />} />} {/* Redirect non-admins */}
        {/* Catch-all route (optional) */}
        <Route path="*" element={<HomePage />} />
      </Routes>
    </>
  );
};

export default App;