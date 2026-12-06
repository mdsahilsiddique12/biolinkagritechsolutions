/**
 * BioLink Agritech Solutions - Shared Public Configuration
 * Safe to commit for Netlify/Vercel deployments (NEVER put secret API keys or refresh tokens here).
 * Put secret keys (GEMINI_API_KEY, GOOGLE_CLIENT_SECRET, DRIVE_REFRESH_TOKEN) in Netlify Environment Variables.
 */
window.BioLinkConfig = {
  googleClientId: '',
  driveFolderName: 'BioLink_Agritech_CRM',
  driveFolderId: '',
  defaultLanguage: 'Hinglish',
  geminiModel: 'gemini-2.5-flash',
  authorizedUsers: [
    { email: 'mdsahilsiddique12@gmail.com', name: 'Sahil Siddique (Admin)', role: 'admin' },
    { email: 'md2005aamir@gmail.com', name: 'Aamir (Agent)', role: 'agent' },
    { email: 'admin@biolinkagritech.com', name: 'Rajesh Verma (Admin)', role: 'admin' },
    { email: 'agent1@biolinkagritech.com', name: 'Priya Sharma (Agent)', role: 'agent' },
    { email: 'agent2@biolinkagritech.com', name: 'Amit Patel (Agent)', role: 'agent' }
  ],
  firebaseConfig: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  }
};
