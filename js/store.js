/**
 * BioLink Agritech Solutions - Data, Auth (Google Sign-In) & Audio Storage Layer
 * Supports both Zero-Config Local Mode (localStorage + IndexedDB) and Live Firebase Mode.
 */
window.BioLinkStore = (function () {
  'use strict';

  var SETTINGS_KEY = 'biolink_crm_settings_v1';
  var LEADS_KEY = 'biolink_crm_leads_v1';
  var SESSION_KEY = 'biolink_crm_session_v1';
  var IDB_NAME = 'biolink_audio_db';
  var IDB_STORE = 'recordings';

  var DEFAULT_AUTHORIZED = [
    { email: 'admin@biolinkagritech.com', name: 'Rajesh Verma (Admin)', role: 'admin' },
    { email: 'agent1@biolinkagritech.com', name: 'Priya Sharma (Agent)', role: 'agent' },
    { email: 'agent2@biolinkagritech.com', name: 'Amit Patel (Agent)', role: 'agent' }
  ];

  function todayOffset(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  var SEED_LEADS = [
    {
      id: 'lead-101',
      companyName: 'Sahyadri Farmers Producer Co. Ltd.',
      contactPerson: 'Vilas Shinde',
      contactRole: 'Procurement Manager',
      phone: '+91 98230 44120',
      location: 'Nashik, Maharashtra',
      pinCode: '422003',
      buyerCategory: 'FPO',
      monthlyVolume: 45,
      product: 'Solid FOM',
      quotedPrice: 3800,
      transportTerms: 'FOR/Delivered',
      assignedAgent: 'Priya Sharma',
      callStatus: 'Follow-up Needed',
      recordingUrl: '',
      recordingName: '',
      callNotes: 'Interested in 3 truckloads/month for grape & onion cluster farmers. Requested FCO lab report on WhatsApp before committee approval.',
      nextFollowUpDate: todayOffset(0),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'lead-102',
      companyName: 'Doomdooma Heritage Tea Estate',
      contactPerson: 'Anirban Gogoi',
      contactRole: 'Estate Manager',
      phone: '+91 94350 77812',
      location: 'Tinsukia, Assam',
      pinCode: '786151',
      buyerCategory: 'Tea Estate',
      monthlyVolume: 30,
      product: 'Solid FOM',
      quotedPrice: 4100,
      transportTerms: 'Extra as Actuals',
      assignedAgent: 'Amit Patel',
      callStatus: 'Positive',
      recordingUrl: '',
      recordingName: '',
      callNotes: 'Approved Organic Carbon >14% and Moisture <25% specs. Confirmed 15T initial trial truck next week.',
      nextFollowUpDate: todayOffset(2),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'lead-103',
      companyName: 'Patna Agro & Dairy Feed Mills',
      contactPerson: 'Sanjay Kumar',
      contactRole: 'Purchase Director',
      phone: '+91 99340 11290',
      location: 'Patna, Bihar',
      pinCode: '800001',
      buyerCategory: 'Industrial Buyer',
      monthlyVolume: 60,
      product: 'Corn DDGS',
      quotedPrice: 26500,
      transportTerms: 'Ex-Factory',
      assignedAgent: 'Priya Sharma',
      callStatus: 'Follow-up Needed',
      recordingUrl: '',
      recordingName: '',
      callNotes: 'Checking crude protein 45% lab COA with nutritionist. Asked for Ex-Factory vs FOR comparison.',
      nextFollowUpDate: todayOffset(-1),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'lead-104',
      companyName: 'Kinnaur Himalayan Apple Orchards',
      contactPerson: 'Devendra Negi',
      contactRole: 'Orchard Owner',
      phone: '+91 98160 55431',
      location: 'Kinnaur, Himachal Pradesh',
      pinCode: '172107',
      buyerCategory: 'Orchard Farmer',
      monthlyVolume: 15,
      product: 'Sea Buckthorn',
      quotedPrice: 48000,
      transportTerms: 'FOR/Delivered',
      assignedAgent: 'Amit Patel',
      callStatus: 'No Answer',
      recordingUrl: '',
      recordingName: '',
      callNotes: 'Line rang twice, no pickup. Try calling around 4 PM IST.',
      nextFollowUpDate: todayOffset(0),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'lead-105',
      companyName: 'Kisan Bio-Input & Feed Traders',
      contactPerson: 'Mahesh Choudhary',
      contactRole: 'Proprietor',
      phone: '+91 98290 67321',
      location: 'Jaipur, Rajasthan',
      pinCode: '302013',
      buyerCategory: 'Trader',
      monthlyVolume: 30,
      product: 'Rice DDGS',
      quotedPrice: 24200,
      transportTerms: 'Ex-Factory',
      assignedAgent: 'Priya Sharma',
      callStatus: 'Negative',
      recordingUrl: '',
      recordingName: '',
      callNotes: 'Currently stocked for 45 days from local Haryana plant. Re-pitch next month.',
      nextFollowUpDate: todayOffset(14),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'lead-106',
      companyName: 'Ganga Bio-Fuel & Cattle Feed Unit',
      contactPerson: 'Rakesh Tiwari',
      contactRole: 'Plant Head',
      phone: '+91 94150 88940',
      location: 'Meerut, Uttar Pradesh',
      pinCode: '250002',
      buyerCategory: 'Industrial Buyer',
      monthlyVolume: 50,
      product: 'Molasses',
      quotedPrice: 12800,
      transportTerms: 'Extra as Actuals',
      assignedAgent: 'Amit Patel',
      callStatus: 'Positive',
      recordingUrl: '',
      recordingName: '',
      callNotes: 'Brix 82 deg spec accepted. Tanker dispatch quote requested for 25T lot.',
      nextFollowUpDate: todayOffset(1),
      updatedAt: new Date().toISOString()
    }
  ];

  var state = {
    mode: 'local', // 'local' | 'firebase' | 'netlify'
    netlifyAvailable: false,
    netlifyConfig: null,
    netlifyToken: '',
    netlifyTokenExpiresAt: 0,
    driveConnected: false,
    driveStatus: 'disconnected', // 'disconnected' | 'syncing' | 'synced' | 'error'
    driveError: '',
    driveLastSyncAt: '',
    user: null,
    leads: [],
    listeners: [],
    firebaseApp: null,
    auth: null,
    db: null,
    storage: null,
    unsubscribeFirestore: null
  };

  function getDefaultSettings() {
    var cfg = window.BioLinkConfig || {};
    var fb = cfg.firebaseConfig || {};
    return {
      geminiApiKey: '',
      geminiModel: cfg.geminiModel || 'gemini-2.5-flash',
      defaultLanguage: cfg.defaultLanguage || 'Hinglish',
      googleClientId: cfg.googleClientId || '',
      driveFolderId: cfg.driveFolderId || '',
      driveFolderName: cfg.driveFolderName || 'BioLink_Agritech_CRM',
      authorizedUsers: Array.isArray(cfg.authorizedUsers) && cfg.authorizedUsers.length
        ? cfg.authorizedUsers.slice()
        : DEFAULT_AUTHORIZED.slice(),
      firebaseConfig: {
        apiKey: fb.apiKey || '',
        authDomain: fb.authDomain || '',
        projectId: fb.projectId || '',
        storageBucket: fb.storageBucket || '',
        messagingSenderId: fb.messagingSenderId || '',
        appId: fb.appId || ''
      }
    };
  }

  function isLocalHostEnvironment() {
    if (typeof window === 'undefined' || !window.location) return true;
    var h = window.location.hostname || '';
    return window.location.protocol === 'file:' || h === 'localhost' || h === '127.0.0.1';
  }

  function loadSettings() {
    var def = getDefaultSettings();
    var nf = state.netlifyConfig || {};
    if (nf.googleClientId && !def.googleClientId) def.googleClientId = nf.googleClientId;
    if (nf.firebaseConfig && nf.firebaseConfig.apiKey) {
      def.firebaseConfig = Object.assign({}, def.firebaseConfig, nf.firebaseConfig);
    }
    if (Array.isArray(nf.authorizedUsers) && nf.authorizedUsers.length) {
      def.authorizedUsers = nf.authorizedUsers.slice();
    }

    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return def;
      var parsed = JSON.parse(raw);
      return {
        geminiApiKey: parsed.geminiApiKey || '',
        geminiModel: parsed.geminiModel || def.geminiModel,
        defaultLanguage: parsed.defaultLanguage || def.defaultLanguage,
        googleClientId: parsed.googleClientId || def.googleClientId,
        driveFolderId: parsed.driveFolderId || def.driveFolderId,
        driveFolderName: parsed.driveFolderName || def.driveFolderName,
        authorizedUsers:
          Array.isArray(nf.authorizedUsers) && nf.authorizedUsers.length && !isLocalHostEnvironment()
            ? nf.authorizedUsers.slice()
            : Array.isArray(parsed.authorizedUsers) && parsed.authorizedUsers.length
              ? parsed.authorizedUsers
              : def.authorizedUsers,
        firebaseConfig: Object.assign({}, def.firebaseConfig, parsed.firebaseConfig || {})
      };
    } catch (e) {
      return def;
    }
  }

  function saveSettings(newSettings) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    notify();
  }

  function isFirebaseConfigured(settings) {
    var cfg = (settings || loadSettings()).firebaseConfig || {};
    return Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId);
  }

  function isGoogleDriveConfigured(settings) {
    var s = settings || loadSettings();
    return Boolean(String(s.googleClientId || '').trim());
  }

  function subscribe(fn) {
    state.listeners.push(fn);
    return function () {
      state.listeners = state.listeners.filter(function (l) { return l !== fn; });
    };
  }

  function notify() {
    state.listeners.forEach(function (fn) {
      try { fn(state); } catch (e) { console.error(e); }
    });
  }

  // --- IndexedDB for local audio file persistence ---
  function openAudioDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB not supported'));
        return;
      }
      var req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = function (e) { resolve(e.target.result); };
      req.onerror = function (e) { reject(e.target.error); };
    });
  }

  async function saveLocalAudioBlob(file) {
    var db = await openAudioDb();
    var id = 'rec-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(file, id);
      tx.oncomplete = function () { resolve('idb://' + id); };
      tx.onerror = function (e) { reject(e.target.error); };
    });
  }

  async function resolvePlayableAudioUrl(recordingUrl) {
    if (!recordingUrl) return { playableUrl: '', externalUrl: '', isDrive: false };
    var url = String(recordingUrl).trim();

    if (url.indexOf('idb://') === 0) {
      var id = url.slice(6);
      try {
        var db = await openAudioDb();
        var blob = await new Promise(function (resolve, reject) {
          var tx = db.transaction(IDB_STORE, 'readonly');
          var req = tx.objectStore(IDB_STORE).get(id);
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function (e) { reject(e.target.error); };
        });
        if (blob) {
          return { playableUrl: URL.createObjectURL(blob), externalUrl: '', isDrive: false };
        }
      } catch (e) {
        console.warn('Could not load local audio:', e);
      }
      return { playableUrl: '', externalUrl: '', isDrive: false };
    }

    // Parse Google Drive share links into direct download/stream link
    var driveMatch =
      url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i) ||
      url.match(/drive\.google\.com\/open\?id=([^&#]+)/i) ||
      url.match(/drive\.google\.com\/uc\?.*id=([^&#]+)/i);

    if (driveMatch && driveMatch[1]) {
      var fileId = driveMatch[1];
      if (state.mode === 'netlify' && state.netlifyToken) {
        return {
          playableUrl:
            '/.netlify/functions/crm?action=audio&fileId=' +
            encodeURIComponent(fileId) +
            '&token=' +
            encodeURIComponent(state.netlifyToken),
          externalUrl: 'https://drive.google.com/file/d/' + encodeURIComponent(fileId) + '/view',
          isDrive: true
        };
      }
      var Drive = window.BioLinkDrive;
      if (Drive && Drive.isConnected()) {
        try {
          var blobUrl = await Drive.fetchAudioBlobUrl(fileId);
          return {
            playableUrl: blobUrl,
            externalUrl: 'https://drive.google.com/file/d/' + encodeURIComponent(fileId) + '/view',
            isDrive: true
          };
        } catch (e) {
          console.warn('Authenticated Drive audio fetch failed, using fallback URL:', e);
        }
      }
      return {
        playableUrl: 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(fileId),
        externalUrl: 'https://drive.google.com/file/d/' + encodeURIComponent(fileId) + '/view',
        isDrive: true
      };
    }

    return { playableUrl: url, externalUrl: url, isDrive: false };
  }

  // --- Authorization Check ---
  function checkAuthorizedEmail(email) {
    var clean = String(email || '').trim().toLowerCase();
    var settings = loadSettings();
    var list = settings.authorizedUsers || [];
    if (!list.length) {
      return { authorized: true, role: 'agent', name: clean };
    }
    var match = list.find(function (u) {
      return String(u.email || '').trim().toLowerCase() === clean;
    });
    if (!match) return { authorized: false };
    return { authorized: true, role: match.role || 'agent', name: match.name || clean };
  }

  // --- Local Leads Persistence ---
  function loadLocalLeads() {
    try {
      var raw = localStorage.getItem(LEADS_KEY);
      if (!raw) {
        localStorage.setItem(LEADS_KEY, JSON.stringify(SEED_LEADS));
        return SEED_LEADS.slice();
      }
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : SEED_LEADS.slice();
    } catch (e) {
      return SEED_LEADS.slice();
    }
  }

  function saveLocalLeads(leads) {
    localStorage.setItem(LEADS_KEY, JSON.stringify(leads));
  }

  // --- Dynamic Firebase Loader ---
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      if (document.querySelector('script[src="' + src + '"]')) {
        resolve();
        return;
      }
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Failed to load ' + src)); };
      document.head.appendChild(s);
    });
  }

  async function ensureFirebaseReady() {
    var settings = loadSettings();
    if (!isFirebaseConfigured(settings)) return false;

    if (!window.firebase) {
      var base = 'https://www.gstatic.com/firebasejs/10.12.2/';
      await loadScript(base + 'firebase-app-compat.js');
      await loadScript(base + 'firebase-auth-compat.js');
      await loadScript(base + 'firebase-firestore-compat.js');
      await loadScript(base + 'firebase-storage-compat.js');
    }

    if (!window.firebase.apps.length) {
      state.firebaseApp = window.firebase.initializeApp(settings.firebaseConfig);
    } else {
      state.firebaseApp = window.firebase.app();
    }

    state.auth = window.firebase.auth();
    state.db = window.firebase.firestore();
    try {
      state.storage = window.firebase.storage();
    } catch (e) {
      state.storage = null;
    }
    state.mode = 'firebase';
    return true;
  }

  function subscribeFirestoreLeads() {
    if (state.unsubscribeFirestore) state.unsubscribeFirestore();
    state.unsubscribeFirestore = state.db
      .collection('leads')
      .orderBy('updatedAt', 'desc')
      .onSnapshot(function (snap) {
        var rows = [];
        snap.forEach(function (doc) {
          var data = doc.data();
          data.id = doc.id;
          rows.push(data);
        });
        state.leads = rows;
        notify();
      }, function (err) {
        console.error('Firestore snapshot error:', err);
      });
  }

  async function netlifyFetch(action, options) {
    if (!state.netlifyToken || Date.now() >= state.netlifyTokenExpiresAt - 10000) {
      throw new Error('Google session expired. Please sign in again.');
    }
    var opts = Object.assign({}, options || {});
    opts.headers = Object.assign({}, opts.headers || {}, {
      Authorization: 'Bearer ' + state.netlifyToken
    });
    var res = await fetch('/.netlify/functions/crm?action=' + encodeURIComponent(action), opts);
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      throw new Error(data.error || ('Server error (' + res.status + ')'));
    }
    return data;
  }

  async function refreshNetlifyLeads() {
    if (state.mode !== 'netlify' || !state.netlifyToken) return;
    state.driveStatus = 'syncing';
    notify();
    try {
      var data = await netlifyFetch('leads');
      state.leads = Array.isArray(data.leads) ? data.leads : [];
      state.driveStatus = 'synced';
      state.driveLastSyncAt = data.updatedAt || new Date().toISOString();
      state.driveError = '';
      notify();
      return state.leads;
    } catch (err) {
      state.driveStatus = 'error';
      state.driveError = err.message;
      notify();
      throw err;
    }
  }

  async function signInNetlifyTeam() {
    var cfg = state.netlifyConfig || {};
    var clientId = cfg.googleClientId || loadSettings().googleClientId;
    if (!clientId) {
      throw new Error('GOOGLE_CLIENT_ID is not configured on Netlify.');
    }
    var Drive = window.BioLinkDrive;
    if (!Drive) throw new Error('Google Identity module not loaded.');

    var tokenObj = await Drive.requestIdentityToken(clientId, '');
    state.netlifyToken = tokenObj.accessToken;
    state.netlifyTokenExpiresAt = tokenObj.expiresAt;

    try {
      var me = await netlifyFetch('me');
      state.user = Object.assign({}, me.user, { provider: 'netlify-google' });
      try {
        sessionStorage.setItem('biolink_nf_token', JSON.stringify({
          token: state.netlifyToken,
          expiresAt: state.netlifyTokenExpiresAt,
          user: state.user
        }));
      } catch (e) {}
      state.mode = 'netlify';
      state.driveConnected = Boolean(cfg.driveConfigured);
      await refreshNetlifyLeads();
      return state.user;
    } catch (err) {
      state.netlifyToken = '';
      state.netlifyTokenExpiresAt = 0;
      state.user = null;
      throw err;
    }
  }

  async function init() {
    var settings = loadSettings();

    // 1. Auto-detect Netlify Backend (for deployed multi-user site)
    if (window.location && window.location.protocol !== 'file:') {
      try {
        var cfgRes = await fetch('/.netlify/functions/crm?action=config', { cache: 'no-store' });
        if (cfgRes.ok) {
          var nfCfg = await cfgRes.json();
          if (nfCfg && nfCfg.netlifyBackend) {
            state.netlifyAvailable = true;
            state.netlifyConfig = nfCfg;
            settings = loadSettings();
            if (nfCfg.driveConfigured) {
              state.mode = 'netlify';
              try {
                var cached = JSON.parse(sessionStorage.getItem('biolink_nf_token') || 'null');
                if (cached && cached.token && cached.user && Date.now() < cached.expiresAt - 15000) {
                  state.netlifyToken = cached.token;
                  state.netlifyTokenExpiresAt = cached.expiresAt;
                  state.user = cached.user;
                  state.driveConnected = true;
                  await refreshNetlifyLeads();
                  return;
                }
              } catch (e) {}
              notify();
              return;
            }
          }
        }
      } catch (e) {
        // Not running on Netlify Functions; continue to Firebase or Local mode
      }
    }

    if (isFirebaseConfigured(settings)) {
      try {
        await ensureFirebaseReady();
        state.auth.onAuthStateChanged(async function (fbUser) {
          if (fbUser) {
            var authCheck = checkAuthorizedEmail(fbUser.email);
            if (!authCheck.authorized) {
              await state.auth.signOut();
              state.user = null;
              state.firebaseIdToken = '';
              state.leads = [];
              notify();
              return;
            }
            try {
              state.firebaseIdToken = await fbUser.getIdToken();
            } catch (e) {
              state.firebaseIdToken = '';
            }
            state.user = {
              email: fbUser.email,
              name: fbUser.displayName || authCheck.name,
              role: authCheck.role,
              photoURL: fbUser.photoURL || '',
              provider: 'google-firebase'
            };
            subscribeFirestoreLeads();
          } else {
            if (state.unsubscribeFirestore) state.unsubscribeFirestore();
            state.user = null;
            state.firebaseIdToken = '';
            state.leads = [];
          }
          notify();
        });
        notify();
        return;
      } catch (e) {
        console.warn('Firebase init failed, falling back to local mode:', e);
      }
    }

    // Local / Demo Mode
    state.mode = 'local';
    try {
      var savedSession = localStorage.getItem(SESSION_KEY);
      if (savedSession) {
        var parsedUser = JSON.parse(savedSession);
        var check = checkAuthorizedEmail(parsedUser.email);
        if (check.authorized) {
          state.user = parsedUser;
        }
      }
    } catch (e) {
      state.user = null;
    }
    state.leads = loadLocalLeads();
    notify();
  }

  async function signInWithGoogle() {
    if (state.mode === 'firebase' && state.auth) {
      var provider = new window.firebase.auth.GoogleAuthProvider();
      var res = await state.auth.signInWithPopup(provider);
      var email = res.user && res.user.email;
      var check = checkAuthorizedEmail(email);
      if (!check.authorized) {
        await state.auth.signOut();
        throw new Error('Access denied: "' + email + '" is not in the Authorized Calling Agents / Admin allowlist.');
      }
      return state.user;
    }
    throw new Error('Firebase is not configured. Use Authorized Demo Sign-In or add Firebase Config in Settings.');
  }

  function signInDemo(email) {
    if (!isLocalHostEnvironment()) {
      throw new Error('Demo login is disabled on live domains. Please use Google Sign-In.');
    }
    var check = checkAuthorizedEmail(email);
    if (!check.authorized) {
      throw new Error('Access denied: "' + email + '" is not an authorized BioLink agent or admin.');
    }
    state.user = {
      email: email,
      name: check.name,
      role: check.role,
      provider: 'demo-google'
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(state.user));
    state.leads = loadLocalLeads();
    notify();
    return state.user;
  }

  function mergeLeadsByNewest(localList, remoteList) {
    var byId = {};
    (localList || []).forEach(function (l) { byId[l.id] = l; });
    (remoteList || []).forEach(function (r) {
      var cur = byId[r.id];
      if (!cur || String(r.updatedAt || '') >= String(cur.updatedAt || '')) {
        byId[r.id] = r;
      }
    });
    return Object.keys(byId)
      .map(function (k) { return byId[k]; })
      .sort(function (a, b) {
        return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      });
  }

  async function syncToDrive() {
    var Drive = window.BioLinkDrive;
    if (!Drive || !Drive.isConnected()) return false;
    var settings = loadSettings();
    state.driveStatus = 'syncing';
    state.driveError = '';
    notify();
    try {
      await Drive.pushLeads(
        state.leads,
        settings.driveFolderId,
        settings.driveFolderName,
        state.user ? state.user.email : ''
      );
      state.driveConnected = true;
      state.driveStatus = 'synced';
      state.driveLastSyncAt = new Date().toISOString();
      notify();
      return true;
    } catch (err) {
      state.driveStatus = 'error';
      state.driveError = err.message;
      notify();
      throw err;
    }
  }

  async function pullFromDrive() {
    var Drive = window.BioLinkDrive;
    if (!Drive || !Drive.isConnected()) {
      throw new Error('Connect Google Drive first.');
    }
    var settings = loadSettings();
    state.driveStatus = 'syncing';
    state.driveError = '';
    notify();
    try {
      var remoteLeads = await Drive.pullLeads(settings.driveFolderId, settings.driveFolderName);
      if (remoteLeads && remoteLeads.length) {
        state.leads = mergeLeadsByNewest(state.leads, remoteLeads);
        saveLocalLeads(state.leads);
      } else {
        if (!state.leads.length) state.leads = loadLocalLeads();
        await Drive.pushLeads(
          state.leads,
          settings.driveFolderId,
          settings.driveFolderName,
          state.user ? state.user.email : ''
        );
      }
      state.driveConnected = true;
      state.driveStatus = 'synced';
      state.driveLastSyncAt = new Date().toISOString();
      notify();
      return state.leads;
    } catch (err) {
      state.driveStatus = 'error';
      state.driveError = err.message;
      notify();
      throw err;
    }
  }

  async function connectGoogleDrive(signInAsUser) {
    var Drive = window.BioLinkDrive;
    if (!Drive) throw new Error('Google Drive module not loaded.');
    var settings = loadSettings();
    if (!isGoogleDriveConfigured(settings)) {
      throw new Error('Enter your Google OAuth Client ID in Settings to connect Google Drive.');
    }

    await Drive.requestAccessToken(settings.googleClientId, '');
    var profile = await Drive.fetchUserProfile();

    if (signInAsUser) {
      var check = checkAuthorizedEmail(profile.email);
      if (!check.authorized) {
        Drive.disconnect();
        throw new Error('Access denied: "' + profile.email + '" is not in the Authorized Calling Agents / Admin allowlist.');
      }
      state.user = {
        email: profile.email,
        name: profile.name || check.name,
        role: check.role,
        photoURL: profile.picture || '',
        provider: 'google-drive-oauth'
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(state.user));
      if (!state.leads.length) state.leads = loadLocalLeads();
    }

    state.driveConnected = true;
    await pullFromDrive();
    // Ensure Drive has merged changes if local had newer edits
    await syncToDrive();
    return state.user;
  }

  async function signOut() {
    if (state.mode === 'firebase' && state.auth) {
      await state.auth.signOut();
    }
    if (window.BioLinkDrive) {
      window.BioLinkDrive.disconnect();
    }
    try { sessionStorage.removeItem('biolink_nf_token'); } catch (e) {}
    localStorage.removeItem(SESSION_KEY);
    state.netlifyToken = '';
    state.netlifyTokenExpiresAt = 0;
    state.user = null;
    state.driveConnected = false;
    state.driveStatus = 'disconnected';
    state.driveError = '';
    notify();
  }

  async function saveLead(leadData) {
    var now = new Date().toISOString();
    var isNew = !leadData.id;
    var record = Object.assign({}, leadData, {
      id: leadData.id || ('lead-' + Date.now()),
      updatedAt: now
    });

    if (state.mode === 'netlify') {
      state.driveStatus = 'syncing';
      notify();
      var res = await netlifyFetch('saveLead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead: record })
      });
      state.leads = Array.isArray(res.leads) ? res.leads : state.leads;
      state.driveStatus = 'synced';
      state.driveLastSyncAt = new Date().toISOString();
      notify();
      return res.lead || record;
    }

    if (state.mode === 'firebase' && state.db) {
      var docRef = state.db.collection('leads').doc(record.id);
      await docRef.set(record, { merge: true });
      return record;
    }

    var leads = state.leads.slice();
    if (isNew) {
      leads.unshift(record);
    } else {
      var idx = leads.findIndex(function (l) { return l.id === record.id; });
      if (idx >= 0) leads[idx] = record;
      else leads.unshift(record);
    }
    state.leads = leads;
    saveLocalLeads(leads);
    notify();
    if (window.BioLinkDrive && window.BioLinkDrive.isConnected()) {
      syncToDrive().catch(function (e) { console.warn('Drive auto-sync failed:', e); });
    }
    return record;
  }

  async function deleteLead(leadId) {
    if (state.mode === 'netlify') {
      var res = await netlifyFetch('deleteLead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: leadId })
      });
      state.leads = Array.isArray(res.leads) ? res.leads : state.leads.filter(function (l) { return l.id !== leadId; });
      notify();
      return;
    }
    if (state.mode === 'firebase' && state.db) {
      await state.db.collection('leads').doc(leadId).delete();
      return;
    }
    state.leads = state.leads.filter(function (l) { return l.id !== leadId; });
    saveLocalLeads(state.leads);
    notify();
    if (window.BioLinkDrive && window.BioLinkDrive.isConnected()) {
      syncToDrive().catch(function (e) { console.warn('Drive auto-sync failed:', e); });
    }
  }

  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var result = String(reader.result || '');
        var idx = result.indexOf(',');
        resolve(idx >= 0 ? result.slice(idx + 1) : result);
      };
      reader.onerror = function () { reject(new Error('Failed to read audio file.')); };
      reader.readAsDataURL(file);
    });
  }

  async function uploadCallRecording(leadId, file) {
    if (state.mode === 'netlify') {
      if (file.size > 4.2 * 1024 * 1024) {
        throw new Error('File exceeds 4 MB direct upload limit; upload to Google Drive and paste the link below.');
      }
      var b64 = await fileToBase64(file);
      var res = await netlifyFetch('uploadAudio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: leadId,
          fileName: file.name,
          mimeType: file.type || 'audio/mpeg',
          base64Data: b64
        })
      });
      return res.viewUrl;
    }
    var Drive = window.BioLinkDrive;
    if (Drive && Drive.isConnected()) {
      var settings = loadSettings();
      var uploaded = await Drive.uploadAudioFile(
        leadId,
        file,
        settings.driveFolderId,
        settings.driveFolderName
      );
      return uploaded.viewUrl;
    }
    if (state.mode === 'firebase' && state.storage) {
      var path = 'call-recordings/' + leadId + '/' + Date.now() + '_' + file.name.replace(/[^\w.-]/g, '_');
      var ref = state.storage.ref().child(path);
      await ref.put(file);
      return await ref.getDownloadURL();
    }
    return await saveLocalAudioBlob(file);
  }

  async function seedSampleLeadsToStore() {
    if (state.mode === 'netlify') {
      var res = await netlifyFetch('importLeads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads: SEED_LEADS })
      });
      state.leads = Array.isArray(res.leads) ? res.leads : SEED_LEADS.slice();
      notify();
      return;
    }
    if (state.mode === 'firebase' && state.db) {
      var batch = state.db.batch();
      SEED_LEADS.forEach(function (lead) {
        var ref = state.db.collection('leads').doc(lead.id);
        batch.set(ref, lead, { merge: true });
      });
      await batch.commit();
      return;
    }
    state.leads = SEED_LEADS.slice();
    saveLocalLeads(state.leads);
    notify();
    if (window.BioLinkDrive && window.BioLinkDrive.isConnected()) {
      syncToDrive().catch(function (e) { console.warn('Drive auto-sync failed:', e); });
    }
  }

  function exportLeadsCsv() {
    var headers = [
      'id', 'companyName', 'contactPerson', 'contactRole', 'phone',
      'location', 'pinCode', 'buyerCategory', 'monthlyVolume', 'product',
      'quotedPrice', 'transportTerms', 'assignedAgent', 'callStatus',
      'recordingUrl', 'nextFollowUpDate', 'callNotes'
    ];
    var esc = function (val) {
      var s = String(val == null ? '' : val).replace(/"/g, '""');
      return '"' + s + '"';
    };
    var rows = [headers.join(',')];
    state.leads.forEach(function (lead) {
      rows.push(headers.map(function (h) { return esc(lead[h]); }).join(','));
    });
    return rows.join('\r\n');
  }

  function parseCsvRows(text) {
    var rows = [];
    var row = [];
    var cell = '';
    var inQuotes = false;
    var s = String(text || '').replace(/^\uFEFF/, '');

    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (inQuotes) {
        if (ch === '"' && s[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(cell.trim());
          cell = '';
        } else if (ch === '\r' || ch === '\n') {
          if (ch === '\r' && s[i + 1] === '\n') i++;
          row.push(cell.trim());
          if (row.some(function (c) { return c !== ''; })) rows.push(row);
          row = [];
          cell = '';
        } else {
          cell += ch;
        }
      }
    }
    row.push(cell.trim());
    if (row.some(function (c) { return c !== ''; })) rows.push(row);
    return rows;
  }

  async function importLeadsCsv(csvText) {
    var rows = parseCsvRows(csvText);
    if (rows.length < 2) {
      throw new Error('CSV must include a header row and at least one lead row.');
    }

    var headers = rows[0].map(function (h) {
      return h.toLowerCase().replace(/[^a-z0-9]/g, '');
    });

    function colIndex(aliases) {
      for (var i = 0; i < aliases.length; i++) {
        var idx = headers.indexOf(aliases[i]);
        if (idx >= 0) return idx;
      }
      return -1;
    }

    var map = {
      id: colIndex(['id']),
      companyName: colIndex(['companyname', 'company', 'customername', 'name']),
      contactPerson: colIndex(['contactperson', 'contact', 'person']),
      contactRole: colIndex(['contactrole', 'role', 'designation']),
      phone: colIndex(['phone', 'phonenumber', 'mobile']),
      location: colIndex(['location', 'districtstate', 'district', 'address', 'city']),
      pinCode: colIndex(['pincode', 'pin', 'zipcode']),
      buyerCategory: colIndex(['buyercategory', 'category', 'buyertype']),
      monthlyVolume: colIndex(['monthlyvolume', 'volume', 'tonnes']),
      product: colIndex(['product', 'productselected']),
      quotedPrice: colIndex(['quotedprice', 'price', 'rate']),
      transportTerms: colIndex(['transportterms', 'transport', 'logistics']),
      assignedAgent: colIndex(['assignedagent', 'agent']),
      callStatus: colIndex(['callstatus', 'status', 'outcome']),
      recordingUrl: colIndex(['recordingurl', 'recording']),
      nextFollowUpDate: colIndex(['nextfollowupdate', 'followupdate', 'followup']),
      callNotes: colIndex(['callnotes', 'notes', 'remarks'])
    };

    var imported = [];
    var now = new Date().toISOString();

    for (var r = 1; r < rows.length; r++) {
      var cols = rows[r];
      var get = function (idx, fallback) {
        return idx >= 0 && cols[idx] != null && cols[idx] !== '' ? cols[idx] : fallback;
      };
      var company = get(map.companyName, '');
      var phone = get(map.phone, '');
      if (!company && !phone) continue;

      imported.push({
        id: get(map.id, 'lead-' + Date.now() + '-' + r),
        companyName: company || 'Unnamed Lead',
        contactPerson: get(map.contactPerson, ''),
        contactRole: get(map.contactRole, ''),
        phone: phone,
        location: get(map.location, ''),
        pinCode: get(map.pinCode, ''),
        buyerCategory: get(map.buyerCategory, 'Trader'),
        monthlyVolume: Number(get(map.monthlyVolume, 15)) || 15,
        product: get(map.product, 'Solid FOM'),
        quotedPrice: get(map.quotedPrice, '') ? Number(get(map.quotedPrice, '')) : '',
        transportTerms: get(map.transportTerms, 'Ex-Factory'),
        assignedAgent: get(map.assignedAgent, state.user ? state.user.name.replace(/\s*\(.*\)$/, '') : ''),
        callStatus: get(map.callStatus, 'Follow-up Needed'),
        recordingUrl: get(map.recordingUrl, ''),
        recordingName: '',
        nextFollowUpDate: get(map.nextFollowUpDate, ''),
        callNotes: get(map.callNotes, ''),
        updatedAt: now
      });
    }

    if (!imported.length) {
      throw new Error('No valid leads found in CSV.');
    }

    if (state.mode === 'netlify') {
      var nfRes = await netlifyFetch('importLeads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads: imported })
      });
      state.leads = Array.isArray(nfRes.leads) ? nfRes.leads : state.leads;
      notify();
      return imported.length;
    }

    if (state.mode === 'firebase' && state.db) {
      var batch = state.db.batch();
      imported.forEach(function (lead) {
        var ref = state.db.collection('leads').doc(lead.id);
        batch.set(ref, lead, { merge: true });
      });
      await batch.commit();
      return imported.length;
    }

    var existingById = {};
    state.leads.forEach(function (l) { existingById[l.id] = l; });
    imported.forEach(function (l) { existingById[l.id] = l; });
    state.leads = Object.keys(existingById).map(function (k) { return existingById[k]; });
    saveLocalLeads(state.leads);
    notify();
    if (window.BioLinkDrive && window.BioLinkDrive.isConnected()) {
      syncToDrive().catch(function (e) { console.warn('Drive auto-sync failed:', e); });
    }
    return imported.length;
  }

  return {
    getState: function () { return state; },
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    isFirebaseConfigured: isFirebaseConfigured,
    isGoogleDriveConfigured: isGoogleDriveConfigured,
    isLocalHostEnvironment: isLocalHostEnvironment,
    getNetlifyAuthToken: function () {
      if (state.netlifyConfig && state.netlifyConfig.geminiConfigured) {
        if (state.mode === 'netlify' && state.netlifyToken) return state.netlifyToken;
        if (state.mode === 'firebase' && state.firebaseIdToken) return state.firebaseIdToken;
      }
      return '';
    },
    subscribe: subscribe,
    init: init,
    signInWithGoogle: signInWithGoogle,
    signInNetlifyTeam: signInNetlifyTeam,
    refreshNetlifyLeads: refreshNetlifyLeads,
    signInDemo: signInDemo,
    connectGoogleDrive: connectGoogleDrive,
    syncToDrive: syncToDrive,
    pullFromDrive: pullFromDrive,
    signOut: signOut,
    saveLead: saveLead,
    deleteLead: deleteLead,
    uploadCallRecording: uploadCallRecording,
    resolvePlayableAudioUrl: resolvePlayableAudioUrl,
    seedSampleLeadsToStore: seedSampleLeadsToStore,
    exportLeadsCsv: exportLeadsCsv,
    importLeadsCsv: importLeadsCsv
  };
})();
