/**
 * Shared Google Auth Verification & Company Google Drive API v3 Helper
 * Runs inside Netlify Functions (Node 18+ native fetch).
 */
'use strict';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const DEFAULT_FOLDER_NAME = 'BioLink_Agritech_CRM';
const RECORDINGS_FOLDER_NAME = 'Call_Recordings';
const LEADS_FILE_NAME = 'biolink_crm_leads.json';

function json(statusCode, body, extraHeaders) {
  return {
    statusCode,
    headers: Object.assign(
      {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      },
      extraHeaders || {}
    ),
    body: JSON.stringify(body)
  };
}

function parseAuthorizedList() {
  const raw = process.env.AUTHORIZED_EMAILS || '';
  const adminRaw = process.env.ADMIN_EMAILS || '';
  const admins = new Set(
    adminRaw
      .split(/[\s,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );

  const entries = raw
    .split(/\r?\n|,/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((entry) => {
      const parts = entry.split(':').map((p) => p.trim());
      const email = (parts[0] || '').toLowerCase();
      const explicitRole = (parts[1] || '').toLowerCase();
      const role = explicitRole === 'admin' || admins.has(email) ? 'admin' : 'agent';
      return { email, role };
    })
    .filter((u) => u.email.includes('@'));

  return { entries, admins };
}

async function verifyCaller(event) {
  const authHeader =
    (event.headers && (event.headers.authorization || event.headers.Authorization)) || '';
  const queryToken = (event.queryStringParameters && event.queryStringParameters.token) || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : queryToken.trim();

  if (!token) {
    throw Object.assign(new Error('Missing Google authorization token.'), { statusCode: 401 });
  }

  let info = null;
  const fbApiKey = (process.env.FIREBASE_API_KEY || '').trim();

  // Support Firebase ID tokens (JWT with 3 segments) when FIREBASE_API_KEY is configured
  if (token.split('.').length === 3 && fbApiKey) {
    const fbRes = await fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(fbApiKey),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token })
      }
    );
    if (!fbRes.ok) {
      throw Object.assign(new Error('Invalid or expired Firebase session. Please sign in again.'), {
        statusCode: 401
      });
    }
    const fbData = await fbRes.json();
    const u = fbData && fbData.users && fbData.users[0];
    if (!u || !u.email) {
      throw Object.assign(new Error('Firebase user email missing.'), { statusCode: 401 });
    }
    info = {
      email: u.email,
      email_verified: String(Boolean(u.emailVerified)),
      name: u.displayName || u.email,
      isFirebase: true
    };
  } else {
    const infoRes = await fetch(
      'https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=' + encodeURIComponent(token)
    );
    if (!infoRes.ok) {
      throw Object.assign(new Error('Invalid or expired Google token. Please sign in again.'), {
        statusCode: 401
      });
    }
    info = await infoRes.json();

    const expectedClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    const tokenAud = info.aud || info.azp || '';
    if (expectedClientId && tokenAud !== expectedClientId) {
      throw Object.assign(new Error('Google token client mismatch.'), { statusCode: 403 });
    }
  }

  if (String(info.email_verified) !== 'true' || !info.email) {
    throw Object.assign(new Error('Verified Google email is required.'), { statusCode: 403 });
  }

  const email = info.email.toLowerCase();
  const { entries, admins } = parseAuthorizedList();
  let role = admins.has(email) ? 'admin' : 'agent';

  if (entries.length > 0) {
    const match = entries.find((u) => u.email === email);
    if (!match && !admins.has(email)) {
      throw Object.assign(
        new Error('Access denied: "' + info.email + '" is not in AUTHORIZED_EMAILS.'),
        { statusCode: 403 }
      );
    }
    if (match) role = match.role;
  }

  let displayName = info.name || info.email;
  if (!info.isFirebase) {
    try {
      const profRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: 'Bearer ' + token }
      });
      if (profRes.ok) {
        const prof = await profRes.json();
        displayName = prof.name || info.email;
      }
    } catch (e) {
      // Non-fatal; email is already verified
    }
  }

  return { email: info.email, name: displayName, role };
}

async function getCompanyDriveAccessToken() {
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  const refreshToken = (process.env.DRIVE_REFRESH_TOKEN || '').trim();

  if (!clientId || !clientSecret || !refreshToken) {
    throw Object.assign(
      new Error('Server Drive credentials missing (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, DRIVE_REFRESH_TOKEN).'),
      { statusCode: 500 }
    );
  }

  const params = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token'
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString()
  });
  if (!res.ok) {
    const txt = await res.text();
    throw Object.assign(new Error('Failed to refresh Drive token: ' + txt.slice(0, 180)), {
      statusCode: 500
    });
  }
  const data = await res.json();
  return data.access_token;
}

async function driveFetch(driveToken, url, options) {
  const opts = Object.assign({}, options || {});
  opts.headers = Object.assign({}, opts.headers || {}, {
    Authorization: 'Bearer ' + driveToken
  });
  const res = await fetch(url, opts);
  if (!res.ok) {
    const txt = await res.text();
    throw new Error('Drive API (' + res.status + '): ' + txt.slice(0, 220));
  }
  return res;
}

async function findDriveItem(driveToken, query) {
  const url =
    DRIVE_API +
    '/files?q=' +
    encodeURIComponent(query) +
    '&fields=' +
    encodeURIComponent('files(id,name,mimeType,webViewLink,modifiedTime)') +
    '&pageSize=10';
  const res = await driveFetch(driveToken, url);
  const data = await res.json();
  return (data.files && data.files[0]) || null;
}

async function createDriveFolder(driveToken, name, parentId) {
  const meta = { name, mimeType: 'application/vnd.google-apps.folder' };
  if (parentId) meta.parents = [parentId];
  const res = await driveFetch(driveToken, DRIVE_API + '/files?fields=id,name', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(meta)
  });
  return res.json();
}

async function ensureCompanyFolders(driveToken) {
  let rootId = (process.env.DRIVE_FOLDER_ID || '').trim();
  const folderName = (process.env.DRIVE_FOLDER_NAME || DEFAULT_FOLDER_NAME).trim();

  if (!rootId) {
    const safe = folderName.replace(/'/g, "\\'");
    const existing = await findDriveItem(
      driveToken,
      "name = '" + safe + "' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
    );
    rootId = existing ? existing.id : (await createDriveFolder(driveToken, folderName, null)).id;
  }

  const existingRec = await findDriveItem(
    driveToken,
    "name = '" +
      RECORDINGS_FOLDER_NAME +
      "' and '" +
      rootId +
      "' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
  );
  const recordingsFolderId = existingRec
    ? existingRec.id
    : (await createDriveFolder(driveToken, RECORDINGS_FOLDER_NAME, rootId)).id;

  return { rootId, recordingsFolderId };
}

async function readLeadsFromCompanyDrive(driveToken) {
  const { rootId } = await ensureCompanyFolders(driveToken);
  const existing = await findDriveItem(
    driveToken,
    "name = '" + LEADS_FILE_NAME + "' and '" + rootId + "' in parents and trashed = false"
  );
  if (!existing) {
    return { fileId: null, rootId, leads: [], updatedAt: null, updatedBy: null };
  }
  const res = await driveFetch(
    driveToken,
    DRIVE_API + '/files/' + encodeURIComponent(existing.id) + '?alt=media'
  );
  const data = await res.json();
  const leads = Array.isArray(data) ? data : Array.isArray(data && data.leads) ? data.leads : [];
  return {
    fileId: existing.id,
    rootId,
    leads,
    updatedAt: (data && data.updatedAt) || null,
    updatedBy: (data && data.updatedBy) || null
  };
}

async function writeLeadsToCompanyDrive(driveToken, rootId, existingFileId, leads, updatedBy) {
  const payload = JSON.stringify(
    {
      app: 'BioLink Agritech Solutions CRM',
      version: 1,
      updatedAt: new Date().toISOString(),
      updatedBy: updatedBy || 'agent',
      leads: leads || []
    },
    null,
    2
  );

  if (existingFileId) {
    await driveFetch(
      driveToken,
      UPLOAD_API + '/files/' + encodeURIComponent(existingFileId) + '?uploadType=media',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: payload
      }
    );
    return existingFileId;
  }

  const boundary = 'biolink_' + Date.now();
  const metadata = JSON.stringify({
    name: LEADS_FILE_NAME,
    mimeType: 'application/json',
    parents: [rootId]
  });
  const body =
    '--' + boundary + '\r\n' +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    metadata + '\r\n' +
    '--' + boundary + '\r\n' +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    payload + '\r\n' +
    '--' + boundary + '--';

  const res = await driveFetch(
    driveToken,
    UPLOAD_API + '/files?uploadType=multipart&fields=id,name',
    {
      method: 'POST',
      headers: { 'Content-Type': 'multipart/related; boundary=' + boundary },
      body
    }
  );
  const created = await res.json();
  return created.id;
}

async function uploadAudioToCompanyDrive(driveToken, leadId, fileName, mimeType, buffer) {
  const { recordingsFolderId } = await ensureCompanyFolders(driveToken);
  const safeName =
    (leadId || 'lead') + '_' + Date.now() + '_' + String(fileName || 'call.mp3').replace(/[^\w.-]/g, '_');

  const boundary = 'biolink_audio_' + Date.now();
  const metadata = JSON.stringify({
    name: safeName,
    parents: [recordingsFolderId]
  });

  const head = Buffer.from(
    '--' + boundary + '\r\n' +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      metadata + '\r\n' +
      '--' + boundary + '\r\n' +
      'Content-Type: ' + (mimeType || 'audio/mpeg') + '\r\n\r\n',
    'utf8'
  );
  const tail = Buffer.from('\r\n--' + boundary + '--', 'utf8');
  const bodyBuffer = Buffer.concat([head, buffer, tail]);

  const res = await driveFetch(
    driveToken,
    UPLOAD_API + '/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: { 'Content-Type': 'multipart/related; boundary=' + boundary },
      body: bodyBuffer
    }
  );
  return res.json();
}

module.exports = {
  DRIVE_API,
  json,
  verifyCaller,
  getCompanyDriveAccessToken,
  driveFetch,
  readLeadsFromCompanyDrive,
  writeLeadsToCompanyDrive,
  uploadAudioToCompanyDrive
};
