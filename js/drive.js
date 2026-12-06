/**
 * BioLink Agritech Solutions - Google Drive API v3 Sync & Recording Storage
 * Uses Google Identity Services (OAuth2 Token Client) + Drive REST API v3.
 */
window.BioLinkDrive = (function () {
  'use strict';

  var GIS_SRC = 'https://accounts.google.com/gsi/client';
  var DRIVE_API = 'https://www.googleapis.com/drive/v3';
  var UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
  var SCOPES = [
    'https://www.googleapis.com/auth/drive.file',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile'
  ].join(' ');

  var DEFAULT_FOLDER_NAME = 'BioLink_Agritech_CRM';
  var RECORDINGS_FOLDER_NAME = 'Call_Recordings';
  var LEADS_FILE_NAME = 'biolink_crm_leads.json';

  var session = {
    accessToken: '',
    expiresAt: 0,
    userEmail: '',
    userName: '',
    folderId: '',
    recordingsFolderId: '',
    leadsFileId: '',
    status: 'disconnected', // 'disconnected' | 'connecting' | 'connected' | 'syncing' | 'error'
    lastSyncAt: '',
    lastError: ''
  };

  function loadGisScript() {
    return new Promise(function (resolve, reject) {
      if (window.google && window.google.accounts && window.google.accounts.oauth2) {
        resolve();
        return;
      }
      var existing = document.querySelector('script[src="' + GIS_SRC + '"]');
      if (existing) {
        existing.addEventListener('load', resolve);
        existing.addEventListener('error', function () {
          reject(new Error('Failed to load Google Identity Services script.'));
        });
        return;
      }
      var s = document.createElement('script');
      s.src = GIS_SRC;
      s.async = true;
      s.defer = true;
      s.onload = resolve;
      s.onerror = function () {
        reject(new Error('Failed to load Google Identity Services script.'));
      };
      document.head.appendChild(s);
    });
  }

  function isConnected() {
    return Boolean(session.accessToken && Date.now() < session.expiresAt - 15000);
  }

  async function apiFetch(url, options) {
    if (!session.accessToken) {
      throw new Error('Google Drive is not connected.');
    }
    var opts = Object.assign({}, options || {});
    opts.headers = Object.assign({}, opts.headers || {}, {
      Authorization: 'Bearer ' + session.accessToken
    });
    var res = await fetch(url, opts);
    if (!res.ok) {
      var errText = await res.text();
      throw new Error('Drive API (' + res.status + '): ' + errText.slice(0, 200));
    }
    return res;
  }

  async function requestTokenWithScopes(clientId, scopes, promptMode, saveToDriveSession) {
    var cleanClientId = String(clientId || '').trim();
    if (!cleanClientId) {
      throw new Error('Google OAuth Client ID is not configured.');
    }
    await loadGisScript();

    return new Promise(function (resolve, reject) {
      try {
        var client = window.google.accounts.oauth2.initTokenClient({
          client_id: cleanClientId,
          scope: scopes,
          callback: function (resp) {
            if (!resp || resp.error) {
              reject(new Error((resp && (resp.error_description || resp.error)) || 'Google authorization cancelled.'));
              return;
            }
            if (saveToDriveSession) {
              session.accessToken = resp.access_token;
              session.expiresAt = Date.now() + (Number(resp.expires_in || 3600) * 1000);
            }
            resolve({
              accessToken: resp.access_token,
              expiresAt: Date.now() + (Number(resp.expires_in || 3600) * 1000)
            });
          }
        });
        client.requestAccessToken({ prompt: promptMode || '' });
      } catch (err) {
        reject(err);
      }
    });
  }

  async function requestAccessToken(clientId, promptMode) {
    var res = await requestTokenWithScopes(clientId, SCOPES, promptMode, true);
    return res.accessToken;
  }

  async function requestIdentityToken(clientId, promptMode) {
    return await requestTokenWithScopes(
      clientId,
      'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile',
      promptMode,
      false
    );
  }

  async function fetchUserProfile() {
    var res = await apiFetch('https://www.googleapis.com/oauth2/v3/userinfo');
    var info = await res.json();
    session.userEmail = info.email || '';
    session.userName = info.name || info.email || 'Google User';
    return {
      email: session.userEmail,
      name: session.userName,
      picture: info.picture || ''
    };
  }

  async function findItem(query) {
    var url =
      DRIVE_API +
      '/files?q=' +
      encodeURIComponent(query) +
      '&fields=' +
      encodeURIComponent('files(id,name,mimeType,webViewLink,modifiedTime)') +
      '&pageSize=10';
    var res = await apiFetch(url);
    var data = await res.json();
    return (data.files && data.files[0]) || null;
  }

  async function createFolder(name, parentId) {
    var meta = {
      name: name,
      mimeType: 'application/vnd.google-apps.folder'
    };
    if (parentId) meta.parents = [parentId];
    var res = await apiFetch(DRIVE_API + '/files?fields=id,name', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(meta)
    });
    return await res.json();
  }

  async function ensureFolders(preferredFolderId, folderName) {
    var rootId = String(preferredFolderId || '').trim();
    var targetName = String(folderName || DEFAULT_FOLDER_NAME).trim() || DEFAULT_FOLDER_NAME;

    if (!rootId) {
      var safeName = targetName.replace(/'/g, "\\'");
      var existing = await findItem(
        "name = '" + safeName + "' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
      );
      if (existing) {
        rootId = existing.id;
      } else {
        var created = await createFolder(targetName, null);
        rootId = created.id;
      }
    }
    session.folderId = rootId;

    var recFolder = await findItem(
      "name = '" + RECORDINGS_FOLDER_NAME + "' and '" + rootId + "' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
    );
    if (recFolder) {
      session.recordingsFolderId = recFolder.id;
    } else {
      var createdRec = await createFolder(RECORDINGS_FOLDER_NAME, rootId);
      session.recordingsFolderId = createdRec.id;
    }
    return rootId;
  }

  async function ensureLeadsFile(preferredFolderId, folderName) {
    var rootId = await ensureFolders(preferredFolderId, folderName);
    var existing = await findItem(
      "name = '" + LEADS_FILE_NAME + "' and '" + rootId + "' in parents and trashed = false"
    );
    if (existing) {
      session.leadsFileId = existing.id;
      return existing;
    }
    return null;
  }

  async function pullLeads(preferredFolderId, folderName) {
    var file = await ensureLeadsFile(preferredFolderId, folderName);
    if (!file) return null;
    var res = await apiFetch(DRIVE_API + '/files/' + encodeURIComponent(file.id) + '?alt=media');
    var data = await res.json();
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.leads)) return data.leads;
    return [];
  }

  async function pushLeads(leads, preferredFolderId, folderName, updatedBy) {
    session.status = 'syncing';
    var rootId = await ensureFolders(preferredFolderId, folderName);
    var payload = JSON.stringify({
      app: 'BioLink Agritech Solutions CRM',
      version: 1,
      updatedAt: new Date().toISOString(),
      updatedBy: updatedBy || session.userEmail || 'agent',
      leads: leads || []
    }, null, 2);

    if (!session.leadsFileId) {
      var existing = await findItem(
        "name = '" + LEADS_FILE_NAME + "' and '" + rootId + "' in parents and trashed = false"
      );
      if (existing) session.leadsFileId = existing.id;
    }

    if (session.leadsFileId) {
      await apiFetch(
        UPLOAD_API + '/files/' + encodeURIComponent(session.leadsFileId) + '?uploadType=media',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: payload
        }
      );
    } else {
      var boundary = 'biolink_' + Date.now();
      var metadata = JSON.stringify({
        name: LEADS_FILE_NAME,
        mimeType: 'application/json',
        parents: [rootId]
      });
      var body =
        '--' + boundary + '\r\n' +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        metadata + '\r\n' +
        '--' + boundary + '\r\n' +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        payload + '\r\n' +
        '--' + boundary + '--';

      var res = await apiFetch(UPLOAD_API + '/files?uploadType=multipart&fields=id,name', {
        method: 'POST',
        headers: { 'Content-Type': 'multipart/related; boundary=' + boundary },
        body: body
      });
      var created = await res.json();
      session.leadsFileId = created.id;
    }

    session.status = 'connected';
    session.lastSyncAt = new Date().toISOString();
    session.lastError = '';
    return session.leadsFileId;
  }

  async function uploadAudioFile(leadId, file, preferredFolderId, folderName) {
    await ensureFolders(preferredFolderId, folderName);
    var parentId = session.recordingsFolderId || session.folderId;
    var safeName = (leadId || 'lead') + '_' + Date.now() + '_' + file.name.replace(/[^\w.-]/g, '_');

    var boundary = 'biolink_audio_' + Date.now();
    var metadata = JSON.stringify({
      name: safeName,
      parents: [parentId]
    });

    var headerPart =
      '--' + boundary + '\r\n' +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      metadata + '\r\n' +
      '--' + boundary + '\r\n' +
      'Content-Type: ' + (file.type || 'audio/mpeg') + '\r\n\r\n';
    var footerPart = '\r\n--' + boundary + '--';

    var multipartBlob = new Blob([headerPart, file, footerPart]);
    var res = await apiFetch(
      UPLOAD_API + '/files?uploadType=multipart&fields=id,name,webViewLink',
      {
        method: 'POST',
        headers: { 'Content-Type': 'multipart/related; boundary=' + boundary },
        body: multipartBlob
      }
    );
    var uploaded = await res.json();
    return {
      fileId: uploaded.id,
      name: uploaded.name || file.name,
      viewUrl: uploaded.webViewLink || ('https://drive.google.com/file/d/' + encodeURIComponent(uploaded.id) + '/view')
    };
  }

  async function fetchAudioBlobUrl(fileId) {
    var res = await apiFetch(DRIVE_API + '/files/' + encodeURIComponent(fileId) + '?alt=media');
    var blob = await res.blob();
    return URL.createObjectURL(blob);
  }

  function disconnect() {
    if (session.accessToken && window.google && window.google.accounts && window.google.accounts.oauth2) {
      try {
        window.google.accounts.oauth2.revoke(session.accessToken, function () {});
      } catch (e) {}
    }
    session.accessToken = '';
    session.expiresAt = 0;
    session.userEmail = '';
    session.userName = '';
    session.folderId = '';
    session.recordingsFolderId = '';
    session.leadsFileId = '';
    session.status = 'disconnected';
    session.lastError = '';
  }

  return {
    DEFAULT_FOLDER_NAME: DEFAULT_FOLDER_NAME,
    getSession: function () { return session; },
    isConnected: isConnected,
    requestAccessToken: requestAccessToken,
    requestIdentityToken: requestIdentityToken,
    fetchUserProfile: fetchUserProfile,
    pullLeads: pullLeads,
    pushLeads: pushLeads,
    uploadAudioFile: uploadAudioFile,
    fetchAudioBlobUrl: fetchAudioBlobUrl,
    disconnect: disconnect
  };
})();
