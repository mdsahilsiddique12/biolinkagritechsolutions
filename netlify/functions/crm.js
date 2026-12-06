/**
 * BioLink Agritech CRM - Shared Company Google Drive Backend (Netlify Function)
 * Handles config discovery, lead CRUD, CSV batch import, audio upload & authenticated streaming.
 */
'use strict';

const {
  DRIVE_API,
  json,
  verifyCaller,
  getCompanyDriveAccessToken,
  driveFetch,
  readLeadsFromCompanyDrive,
  writeLeadsToCompanyDrive,
  uploadAudioToCompanyDrive
} = require('../lib/google');

exports.handler = async function (event) {
  try {
    const qs = event.queryStringParameters || {};
    const action = qs.action || 'leads';

    // Public non-secret configuration endpoint so every user's browser auto-discovers Netlify mode
    if (event.httpMethod === 'GET' && action === 'config') {
      const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
      const driveConfigured = Boolean(
        googleClientId &&
          (process.env.GOOGLE_CLIENT_SECRET || '').trim() &&
          (process.env.DRIVE_REFRESH_TOKEN || '').trim()
      );
      const geminiConfigured = Boolean((process.env.GEMINI_API_KEY || '').trim());

      let firebaseConfig = null;
      if (process.env.FIREBASE_CONFIG_JSON) {
        try {
          firebaseConfig = JSON.parse(process.env.FIREBASE_CONFIG_JSON);
        } catch (e) {}
      } else if (process.env.FIREBASE_API_KEY && process.env.FIREBASE_AUTH_DOMAIN && process.env.FIREBASE_PROJECT_ID) {
        firebaseConfig = {
          apiKey: process.env.FIREBASE_API_KEY.trim(),
          authDomain: process.env.FIREBASE_AUTH_DOMAIN.trim(),
          projectId: process.env.FIREBASE_PROJECT_ID.trim(),
          storageBucket: (process.env.FIREBASE_STORAGE_BUCKET || '').trim(),
          messagingSenderId: (process.env.FIREBASE_MESSAGING_SENDER_ID || '').trim(),
          appId: (process.env.FIREBASE_APP_ID || '').trim()
        };
      }

      const authorizedRaw = (process.env.AUTHORIZED_EMAILS || '').trim();
      const authorizedUsers = authorizedRaw
        ? authorizedRaw
            .split(/\r?\n|,/)
            .map((s) => s.trim())
            .filter(Boolean)
            .map((entry) => {
              const parts = entry.split(':').map((p) => p.trim());
              return {
                email: parts[0],
                name: parts[0],
                role: (parts[1] || 'agent').toLowerCase() === 'admin' ? 'admin' : 'agent'
              };
            })
            .filter((u) => u.email.includes('@'))
        : null;

      return json(200, {
        netlifyBackend: true,
        googleClientId,
        driveConfigured,
        geminiConfigured,
        driveFolderName: (process.env.DRIVE_FOLDER_NAME || 'BioLink_Agritech_CRM').trim(),
        firebaseConfig,
        authorizedUsers
      });
    }

    // All data routes require verified Google Sign-In + authorized email allowlist
    const caller = await verifyCaller(event);

    if (event.httpMethod === 'GET' && action === 'me') {
      return json(200, { user: caller });
    }

    const driveToken = await getCompanyDriveAccessToken();

    if (event.httpMethod === 'GET' && action === 'leads') {
      const state = await readLeadsFromCompanyDrive(driveToken);
      return json(200, {
        leads: state.leads,
        updatedAt: state.updatedAt,
        updatedBy: state.updatedBy
      });
    }

    if (event.httpMethod === 'GET' && action === 'audio') {
      const fileId = (qs.fileId || '').trim();
      if (!fileId) return json(400, { error: 'Missing fileId parameter.' });

      const metaRes = await driveFetch(
        driveToken,
        DRIVE_API + '/files/' + encodeURIComponent(fileId) + '?fields=mimeType,name'
      );
      const meta = await metaRes.json();

      const mediaRes = await driveFetch(
        driveToken,
        DRIVE_API + '/files/' + encodeURIComponent(fileId) + '?alt=media'
      );
      const buf = Buffer.from(await mediaRes.arrayBuffer());
      return {
        statusCode: 200,
        isBase64Encoded: true,
        headers: {
          'Content-Type': meta.mimeType || 'audio/mpeg',
          'Cache-Control': 'private, max-age=300'
        },
        body: buf.toString('base64')
      };
    }

    if (event.httpMethod !== 'POST') {
      return json(405, { error: 'Method not allowed.' });
    }

    const body = JSON.parse(event.body || '{}');

    if (action === 'saveLead') {
      const lead = body.lead;
      if (!lead || !lead.companyName) {
        return json(400, { error: 'Missing lead payload.' });
      }
      const record = Object.assign({}, lead, {
        id: lead.id || 'lead-' + Date.now(),
        updatedAt: new Date().toISOString()
      });

      const current = await readLeadsFromCompanyDrive(driveToken);
      const leads = current.leads.slice();
      const idx = leads.findIndex((l) => l.id === record.id);
      if (idx >= 0) leads[idx] = record;
      else leads.unshift(record);

      await writeLeadsToCompanyDrive(driveToken, current.rootId, current.fileId, leads, caller.email);
      return json(200, { lead: record, leads });
    }

    if (action === 'importLeads') {
      const incoming = Array.isArray(body.leads) ? body.leads : [];
      if (!incoming.length) return json(400, { error: 'No leads provided.' });

      const current = await readLeadsFromCompanyDrive(driveToken);
      const byId = {};
      current.leads.forEach((l) => { byId[l.id] = l; });
      incoming.forEach((l) => {
        const id = l.id || 'lead-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
        byId[id] = Object.assign({}, l, { id, updatedAt: l.updatedAt || new Date().toISOString() });
      });

      const merged = Object.keys(byId).map((k) => byId[k]);
      await writeLeadsToCompanyDrive(driveToken, current.rootId, current.fileId, merged, caller.email);
      return json(200, { count: incoming.length, leads: merged });
    }

    if (action === 'deleteLead') {
      if (caller.role !== 'admin') {
        return json(403, { error: 'Only admins can delete leads.' });
      }
      const leadId = (body.leadId || '').trim();
      if (!leadId) return json(400, { error: 'Missing leadId.' });

      const current = await readLeadsFromCompanyDrive(driveToken);
      const leads = current.leads.filter((l) => l.id !== leadId);
      await writeLeadsToCompanyDrive(driveToken, current.rootId, current.fileId, leads, caller.email);
      return json(200, { leads });
    }

    if (action === 'uploadAudio') {
      const { leadId, fileName, mimeType, base64Data } = body;
      if (!base64Data) return json(400, { error: 'Missing audio base64Data.' });
      const buffer = Buffer.from(base64Data, 'base64');
      const uploaded = await uploadAudioToCompanyDrive(driveToken, leadId, fileName, mimeType, buffer);
      return json(200, {
        fileId: uploaded.id,
        name: uploaded.name || fileName,
        viewUrl:
          uploaded.webViewLink ||
          'https://drive.google.com/file/d/' + encodeURIComponent(uploaded.id) + '/view'
      });
    }

    return json(400, { error: 'Unknown action: ' + action });
  } catch (err) {
    return json(err.statusCode || 500, { error: err.message || 'Internal server error' });
  }
};
