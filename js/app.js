/**
 * BioLink Agritech Solutions - Main UI & Telecalling Dashboard Controller
 */
(function () {
  'use strict';

  var Specs = window.BioLinkSpecs;
  var AI = window.BioLinkAI;
  var Store = window.BioLinkStore;

  var ui = {
    selectedLeadId: null,
    activeAudioObjectUrl: '',
    pendingRecordingUrl: '',
    pendingRecordingName: '',
    pendingStatus: 'Follow-up Needed',
    activePreset: 'all',
    timerSeconds: 0,
    timerInterval: null,
    aiCache: {}, // keyed by leadId + '_' + language
    qaCache: {}  // keyed by leadId + '_' + language + '_' + question
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function statusClass(status) {
    var slug = String(status || 'Follow-up Needed')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    return 'status-badge status-' + slug;
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function formatRupees(val) {
    if (val == null || val === '') return 'On Request';
    return 'Rs. ' + Number(val).toLocaleString('en-IN') + '/Ton';
  }

  // --- Filtering & KPIs ---
  function getFilteredLeads() {
    var leads = Store.getState().leads || [];
    var search = ($('filter-search').value || '').trim().toLowerCase();
    var status = $('filter-status').value;
    var product = $('filter-product').value;
    var datePreset = $('filter-date-preset').value;
    var exactDate = $('filter-exact-date').value;
    var today = todayIso();
    var state = Store.getState();
    var myName = (state.user && state.user.name ? state.user.name.replace(/\s*\(.*\)$/, '') : '').toLowerCase();

    return leads.filter(function (lead) {
      if (ui.activePreset === 'due') {
        if (!lead.nextFollowUpDate || lead.nextFollowUpDate > today || lead.callStatus === 'Negative' || lead.callStatus === 'Wrong Number') {
          return false;
        }
      } else if (ui.activePreset === 'positive') {
        if (lead.callStatus !== 'Positive') return false;
      } else if (ui.activePreset === 'mine' && myName) {
        var assigned = String(lead.assignedAgent || '').toLowerCase();
        if (!assigned || myName.indexOf(assigned) === -1 && assigned.indexOf(myName.split(' ')[0]) === -1) {
          return false;
        }
      }

      if (status && lead.callStatus !== status) return false;
      if (product && lead.product !== product) return false;

      if (datePreset === 'today') {
        if (lead.nextFollowUpDate !== today) return false;
      } else if (datePreset === 'overdue') {
        if (!lead.nextFollowUpDate || lead.nextFollowUpDate >= today) return false;
      } else if (datePreset === 'upcoming') {
        if (!lead.nextFollowUpDate || lead.nextFollowUpDate <= today) return false;
      } else if (datePreset === 'exact' && exactDate) {
        if (lead.nextFollowUpDate !== exactDate) return false;
      }

      if (search) {
        var hay = [
          lead.companyName,
          lead.contactPerson,
          lead.contactRole,
          lead.phone,
          lead.location,
          lead.pinCode,
          lead.buyerCategory,
          lead.assignedAgent
        ].join(' ').toLowerCase();
        if (hay.indexOf(search) === -1) return false;
      }

      return true;
    });
  }

  function renderKpis(allLeads) {
    var today = todayIso();
    var pos = 0;
    var follow = 0;
    var due = 0;
    var neg = 0;
    var posTons = 0;
    var posValue = 0;

    allLeads.forEach(function (l) {
      if (l.callStatus === 'Positive') {
        pos++;
        var vol = Number(l.monthlyVolume) || 15;
        var price = Number(l.quotedPrice) || 0;
        posTons += vol;
        posValue += vol * price;
      }
      if (l.callStatus === 'Follow-up Needed') follow++;
      if (l.callStatus === 'Negative') neg++;
      if (l.nextFollowUpDate && l.nextFollowUpDate <= today && l.callStatus !== 'Negative' && l.callStatus !== 'Wrong Number') {
        due++;
      }
    });

    $('kpi-total').textContent = allLeads.length;
    $('kpi-positive').textContent = pos;
    $('kpi-followup').textContent = follow;
    $('kpi-due').textContent = due;
    $('kpi-negative').textContent = neg;
    var valText = posValue >= 100000
      ? ' · Rs.' + (posValue / 100000).toFixed(1) + 'L/mo'
      : posValue > 0
        ? ' · Rs.' + posValue.toLocaleString('en-IN')
        : '';
    $('kpi-pipeline').textContent = posTons + ' T' + valText;
  }

  function renderLeadsTable() {
    var filtered = getFilteredLeads();
    var tbody = $('leads-tbody');
    var empty = $('leads-empty');

    if (!filtered.length) {
      tbody.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    var today = todayIso();

    tbody.innerHTML = filtered.map(function (lead) {
      var telHref = Specs.formatTelLink(lead.phone);
      var waHref = Specs.buildWhatsAppChatUrl(lead.phone);
      var followLabel = lead.nextFollowUpDate || '-';
      var isOverdue = lead.nextFollowUpDate && lead.nextFollowUpDate < today && lead.callStatus !== 'Negative';

      return (
        '<tr data-lead-id="' + escapeHtml(lead.id) + '">' +
          '<td>' +
            '<div class="lead-company">' + escapeHtml(lead.companyName) + '</div>' +
            '<div class="lead-sub">' + escapeHtml(lead.contactPerson) + (lead.contactRole ? ' &middot; ' + escapeHtml(lead.contactRole) : '') + '</div>' +
          '</td>' +
          '<td>' +
            '<div style="font-weight:700; margin-bottom:4px;">' + escapeHtml(lead.phone) + '</div>' +
            '<div class="table-actions">' +
              '<a class="btn btn-call btn-sm js-stop-prop" href="' + escapeHtml(telHref) + '">Call</a>' +
              '<a class="btn btn-whatsapp btn-sm js-stop-prop" href="' + escapeHtml(waHref) + '" target="_blank" rel="noopener">WA</a>' +
            '</div>' +
          '</td>' +
          '<td>' +
            '<div>' + escapeHtml(lead.location) + '</div>' +
            '<div class="lead-sub">PIN: ' + escapeHtml(lead.pinCode || '-') + '</div>' +
          '</td>' +
          '<td>' +
            '<div style="font-weight:600;">' + escapeHtml(lead.buyerCategory) + '</div>' +
            '<div class="lead-sub">' + escapeHtml(lead.monthlyVolume || 15) + ' Ton/mo</div>' +
          '</td>' +
          '<td>' +
            '<div style="font-weight:700;">' + escapeHtml(lead.product) + '</div>' +
            '<div class="lead-sub">' + escapeHtml(formatRupees(lead.quotedPrice)) + ' &middot; ' + escapeHtml(lead.transportTerms) + '</div>' +
          '</td>' +
          '<td><span class="' + statusClass(lead.callStatus) + '">' + escapeHtml(lead.callStatus) + '</span></td>' +
          '<td>' +
            '<span style="' + (isOverdue ? 'color:#b91c1c;font-weight:700;' : '') + '">' + escapeHtml(followLabel) + '</span>' +
            (lead.recordingUrl ? '<div class="lead-sub">Audio attached</div>' : '') +
          '</td>' +
          '<td>' + escapeHtml(lead.assignedAgent || '-') + '</td>' +
        '</tr>'
      );
    }).join('');
  }

  // --- Two-Pane Calling View ---
  function getSelectedLead() {
    if (!ui.selectedLeadId) return null;
    return (Store.getState().leads || []).find(function (l) {
      return l.id === ui.selectedLeadId;
    }) || null;
  }

  function formatDuration(sec) {
    var m = Math.floor((sec || 0) / 60);
    var s = (sec || 0) % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function stopCallTimer(resetValue) {
    if (ui.timerInterval) {
      clearInterval(ui.timerInterval);
      ui.timerInterval = null;
    }
    if (resetValue) ui.timerSeconds = 0;
    var pill = $('call-timer-pill');
    var btn = $('btn-toggle-timer');
    if (pill) {
      pill.textContent = formatDuration(ui.timerSeconds);
      pill.classList.remove('running');
    }
    if (btn) btn.textContent = ui.timerSeconds > 0 ? 'Resume Timer' : 'Start Timer';
  }

  function startCallTimer() {
    if (ui.timerInterval) return;
    var pill = $('call-timer-pill');
    var btn = $('btn-toggle-timer');
    if (pill) pill.classList.add('running');
    if (btn) btn.textContent = 'Pause Timer';
    ui.timerInterval = setInterval(function () {
      ui.timerSeconds++;
      if ($('call-timer-pill')) {
        $('call-timer-pill').textContent = formatDuration(ui.timerSeconds);
      }
    }, 1000);
  }

  function toggleCallTimer() {
    if (ui.timerInterval) stopCallTimer(false);
    else startCallTimer();
  }

  function startCallingQueue() {
    var leads = getFilteredLeads();
    if (!leads.length) {
      window.alert('No leads match the current filters.');
      return;
    }
    var today = todayIso();
    var prioritized = leads.slice().sort(function (a, b) {
      var score = function (l) {
        if (l.nextFollowUpDate && l.nextFollowUpDate <= today && l.callStatus !== 'Negative' && l.callStatus !== 'Wrong Number') return 0;
        if (l.callStatus === 'Follow-up Needed') return 1;
        if (l.callStatus === 'No Answer') return 2;
        if (l.callStatus === 'Positive') return 3;
        return 4;
      };
      return score(a) - score(b);
    });
    openCallingView(prioritized[0].id);
  }

  function openCallingView(leadId) {
    ui.selectedLeadId = leadId;
    var lead = getSelectedLead();
    if (!lead) {
      closeCallingView();
      return;
    }

    stopCallTimer(true);
    AI.stopSpeaking();
    $('leads-view').classList.add('hidden');
    $('calling-view').classList.remove('hidden');

    renderCallingDashboard(lead);
  }

  function closeCallingView() {
    ui.selectedLeadId = null;
    stopCallTimer(true);
    AI.stopSpeaking();
    $('calling-view').classList.add('hidden');
    $('leads-view').classList.remove('hidden');
    renderLeadsTable();
  }

  function navigateLead(delta) {
    var list = getFilteredLeads();
    if (!list.length) return;
    var idx = list.findIndex(function (l) { return l.id === ui.selectedLeadId; });
    var nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
    openCallingView(list[nextIdx].id);
  }

  function renderCallingDashboard(lead) {
    var state = Store.getState();
    var prod = Specs.getProduct(lead.product);
    var settings = Store.loadSettings();

    // Header
    $('call-company-name').textContent = lead.companyName || 'Unnamed Lead';
    $('call-contact-info').textContent =
      (lead.contactPerson || 'Contact') + (lead.contactRole ? ' (' + lead.contactRole + ')' : '') + ' · ' + (lead.phone || '');
    $('call-buyer-cat').textContent = 'Category: ' + (lead.buyerCategory || '-');
    $('call-location-info').textContent = (lead.location || '-') + (lead.pinCode ? ' - ' + lead.pinCode : '');
    $('call-volume-info').textContent = 'Volume: ' + (lead.monthlyVolume || 15) + ' Tonnes/mo';
    $('call-agent-info').textContent = 'Agent: ' + (lead.assignedAgent || '-');

    var headerBadge = $('call-status-header-badge');
    headerBadge.className = statusClass(lead.callStatus);
    headerBadge.textContent = lead.callStatus || 'Follow-up Needed';
    var attempts = Number(lead.callAttempts) || (Array.isArray(lead.callHistory) ? lead.callHistory.length : 0);
    $('call-attempts-pill').textContent = 'Attempts: ' + attempts;

    $('btn-tel-call').href = Specs.formatTelLink(lead.phone);
    $('btn-wa-chat').href = Specs.buildWhatsAppChatUrl(lead.phone);

    if (state.user && state.user.role === 'admin') {
      $('btn-delete-current-lead').classList.remove('hidden');
    } else {
      $('btn-delete-current-lead').classList.add('hidden');
    }

    // Left Pane: Mandatory Pitch Box
    $('pitch-product').textContent = prod.name;
    $('pitch-rate').textContent = formatRupees(lead.quotedPrice);
    $('pitch-moq').textContent = prod.moq;
    $('pitch-transport').textContent = lead.transportTerms || 'Ex-Factory';
    $('pitch-logistics-note').textContent = 'Dispatch & Packing: ' + prod.packing;

    // Left Pane: Lab Test Sheet & WhatsApp Templates
    $('lab-report-id').textContent = prod.labReportId;
    $('lab-summary').textContent = prod.summary;
    $('lab-specs-tbody').innerHTML = prod.specs.map(function (s) {
      return (
        '<tr>' +
          '<td><strong>' + escapeHtml(s.param) + '</strong></td>' +
          '<td><strong>' + escapeHtml(s.value) + '</strong></td>' +
          '<td>' + escapeHtml(s.standard) + '</td>' +
        '</tr>'
      );
    }).join('');
    $('btn-send-wa-specs').href = Specs.buildWhatsAppSpecsUrl(lead);
    $('btn-send-wa-followup').href = Specs.buildWhatsAppFollowUpUrl(lead);
    $('btn-send-wa-dispatch').href = Specs.buildWhatsAppDispatchUrl(lead);

    // Left Pane: Instant Q&A Copilot reset/chips
    renderQuickQuestionChips();
    $('qa-answer-box').classList.add('hidden');
    $('qa-question-input').value = '';
    $('qa-source-tag').textContent = Store.getNetlifyAuthToken() || settings.geminiApiKey
      ? 'All-Free + Gemini Live'
      : '100% Free Built-in AI';

    // Left Pane: AI Script section (auto-populates instant free humanified script if not cached)
    var langSelect = $('ai-language');
    if (!langSelect.dataset.userTouched) {
      langSelect.value = settings.defaultLanguage || 'Hinglish';
    }
    var cacheKey = lead.id + '_' + langSelect.value;
    if (ui.aiCache[cacheKey]) {
      renderAiResult(ui.aiCache[cacheKey]);
    } else {
      var instantScript = AI.generateFallbackScript(lead, prod, langSelect.value);
      ui.aiCache[cacheKey] = instantScript;
      renderAiResult(instantScript);
    }

    // Right Pane: Post-Call Logging & History
    ui.pendingStatus = lead.callStatus || 'Follow-up Needed';
    syncOutcomeButtons(ui.pendingStatus);
    renderCallHistory(lead);

    $('log-call-notes').value = lead.callNotes || '';
    $('log-followup-date').value = lead.nextFollowUpDate || '';
    $('log-save-status').textContent = '';
    $('log-last-updated').textContent = lead.updatedAt
      ? 'Updated: ' + new Date(lead.updatedAt).toLocaleString()
      : '';

    ui.pendingRecordingUrl = lead.recordingUrl || '';
    ui.pendingRecordingName = lead.recordingName || '';
    $('log-recording-url').value =
      ui.pendingRecordingUrl && ui.pendingRecordingUrl.indexOf('idb://') !== 0
        ? ui.pendingRecordingUrl
        : '';
    refreshAudioPlayer(ui.pendingRecordingUrl, ui.pendingRecordingName);
  }

  function syncOutcomeButtons(activeStatus) {
    var btns = document.querySelectorAll('.outcome-btn');
    btns.forEach(function (btn) {
      if (btn.dataset.status === activeStatus) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  async function refreshAudioPlayer(recordingUrl, recordingName) {
    if (ui.activeAudioObjectUrl) {
      URL.revokeObjectURL(ui.activeAudioObjectUrl);
      ui.activeAudioObjectUrl = '';
    }

    var box = $('audio-player-box');
    var player = $('inline-audio-player');
    var extLink = $('audio-external-link');
    var label = $('audio-filename');

    if (!recordingUrl) {
      box.classList.add('hidden');
      player.removeAttribute('src');
      return;
    }

    var resolved = await Store.resolvePlayableAudioUrl(recordingUrl);
    if (resolved.playableUrl && resolved.playableUrl.indexOf('blob:') === 0) {
      ui.activeAudioObjectUrl = resolved.playableUrl;
    }

    box.classList.remove('hidden');
    label.textContent = recordingName || (resolved.isDrive ? 'Google Drive Recording' : 'Call Recording');
    if (resolved.playableUrl) {
      player.src = resolved.playableUrl;
    } else {
      player.removeAttribute('src');
    }

    if (resolved.externalUrl) {
      extLink.href = resolved.externalUrl;
      extLink.classList.remove('hidden');
    } else {
      extLink.classList.add('hidden');
    }
  }

  function renderQuickQuestionChips() {
    var container = $('qa-quick-chips');
    if (!container || container.dataset.rendered) return;
    container.innerHTML = AI.QUICK_QUESTIONS.map(function (q, idx) {
      return '<button type="button" class="chip-btn js-qa-chip" data-idx="' + idx + '">' + escapeHtml(q.label) + '</button>';
    }).join('');
    container.dataset.rendered = '1';
  }

  function renderCallHistory(lead) {
    var wrap = $('call-history-wrap');
    var list = $('call-history-list');
    var history = Array.isArray(lead.callHistory) ? lead.callHistory : [];
    if (!history.length) {
      wrap.classList.add('hidden');
      list.innerHTML = '';
      return;
    }
    wrap.classList.remove('hidden');
    list.innerHTML = history.slice(0, 12).map(function (h) {
      var when = h.at ? new Date(h.at).toLocaleString() : '';
      var dur = h.durationSec ? ' · ' + formatDuration(h.durationSec) : '';
      return (
        '<div class="history-item">' +
          '<div class="history-meta">' +
            '<span>' + escapeHtml(h.status || 'Logged') + dur + '</span>' +
            '<span class="lead-sub">' + escapeHtml((h.agent || 'Agent') + ' · ' + when) + '</span>' +
          '</div>' +
          (h.note ? '<div>' + escapeHtml(h.note) + '</div>' : '') +
        '</div>'
      );
    }).join('');
  }

  function renderAiResult(res) {
    $('ai-output-container').classList.remove('hidden');
    $('ai-source-tag').textContent =
      res.source === 'gemini'
        ? 'Gemini Live AI (' + (res.model || 'Flash') + ' · ' + res.language + ')'
        : 'All-Free BioLink AI (' + res.language + ')';

    var stagesGrid = $('ai-stages-grid');
    if (res.stages && (res.stages.greeting || res.stages.valueHook || res.stages.trialClose)) {
      stagesGrid.classList.remove('hidden');
      stagesGrid.innerHTML =
        '<div class="stage-card"><div class="stage-label">1. Warm Greeting</div>' + escapeHtml(res.stages.greeting || '') + '</div>' +
        '<div class="stage-card"><div class="stage-label">2. Value Hook</div>' + escapeHtml(res.stages.valueHook || '') + '</div>' +
        '<div class="stage-card"><div class="stage-label">3. Soft Close</div>' + escapeHtml(res.stages.trialClose || '') + '</div>';
    } else {
      stagesGrid.classList.add('hidden');
      stagesGrid.innerHTML = '';
    }

    $('ai-opening-pitch').textContent = res.openingPitch || '';
    $('ai-objections-list').innerHTML = (res.objections || []).map(function (item, i) {
      return (
        '<div class="objection-card">' +
          '<div class="objection-q">Objection ' + (i + 1) + ': "' + escapeHtml(item.objection) + '"</div>' +
          '<div class="objection-a"><strong>Humanified Reply:</strong> ' + escapeHtml(item.reply) + '</div>' +
        '</div>'
      );
    }).join('');
  }

  async function handleAskQuestion(questionText) {
    var lead = getSelectedLead();
    if (!lead) return;
    var q = String(questionText || $('qa-question-input').value || '').trim();
    if (!q) return;

    $('qa-question-input').value = q;
    var lang = $('ai-language').value || 'Hinglish';
    var settings = Store.loadSettings();
    var prod = Specs.getProduct(lead.product);
    var nfToken = Store.getNetlifyAuthToken();
    var btn = $('btn-ask-ai');

    btn.disabled = true;
    btn.textContent = 'Answering...';
    $('qa-source-tag').textContent = 'Thinking...';

    try {
      var res = await AI.answerBuyerQuestion(
        lead,
        prod,
        q,
        lang,
        settings.geminiApiKey,
        settings.geminiModel,
        nfToken
      );
      $('qa-answer-box').classList.remove('hidden');
      $('qa-answer-text').textContent = res.answer || '';
      $('qa-follow-tip').textContent = res.followUpTip ? 'Next Move: ' + res.followUpTip : '';
      $('qa-source-tag').textContent =
        res.source === 'gemini'
          ? 'Gemini Live Answer (' + lang + ')'
          : 'Instant Free AI (' + lang + ')';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Instant Answer';
    }
  }

  async function handleGenerateAi() {
    var lead = getSelectedLead();
    if (!lead) return;

    var btn = $('btn-generate-ai');
    var lang = $('ai-language').value || 'Hinglish';
    var settings = Store.loadSettings();
    var prod = Specs.getProduct(lead.product);

    var nfToken = Store.getNetlifyAuthToken();
    btn.disabled = true;
    btn.textContent = 'Generating Script...';
    $('ai-source-tag').textContent = (nfToken || settings.geminiApiKey) ? 'Enhancing with Gemini...' : 'Crafting humanified script...';

    try {
      var result = await AI.generateCallScript(
        lead,
        prod,
        lang,
        settings.geminiApiKey,
        settings.geminiModel,
        nfToken
      );
      ui.aiCache[lead.id + '_' + lang] = result;
      renderAiResult(result);
    } catch (err) {
      var fallback = AI.generateFallbackScript(lead, prod, lang);
      ui.aiCache[lead.id + '_' + lang] = fallback;
      renderAiResult(fallback);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Generate AI Call Script & Q&A';
    }
  }

  async function saveCurrentCallLog(feedbackText, isExplicitSave) {
    var lead = getSelectedLead();
    if (!lead) return;

    var state = Store.getState();
    var noteText = $('log-call-notes').value.trim();
    var existingHistory = Array.isArray(lead.callHistory) ? lead.callHistory.slice() : [];
    var nextAttempts = Number(lead.callAttempts) || existingHistory.length;

    if (isExplicitSave) {
      nextAttempts += 1;
      existingHistory.unshift({
        at: new Date().toISOString(),
        agent: state.user ? state.user.name.replace(/\s*\(.*\)$/, '') : (lead.assignedAgent || 'Agent'),
        status: ui.pendingStatus,
        durationSec: ui.timerSeconds || 0,
        note: noteText
      });
      if (existingHistory.length > 30) existingHistory = existingHistory.slice(0, 30);
    }

    var updated = Object.assign({}, lead, {
      callStatus: ui.pendingStatus,
      callNotes: noteText,
      nextFollowUpDate: $('log-followup-date').value,
      recordingUrl: ui.pendingRecordingUrl,
      recordingName: ui.pendingRecordingName,
      callAttempts: nextAttempts,
      callHistory: existingHistory
    });

    $('log-save-status').textContent = 'Saving...';
    try {
      var saved = await Store.saveLead(updated);
      var headerBadge = $('call-status-header-badge');
      headerBadge.className = statusClass(saved.callStatus);
      headerBadge.textContent = saved.callStatus;
      $('call-attempts-pill').textContent = 'Attempts: ' + (saved.callAttempts || 0);
      $('log-last-updated').textContent = 'Updated: ' + new Date(saved.updatedAt).toLocaleString();
      $('log-save-status').textContent = feedbackText || 'Saved to database';
      renderCallHistory(saved);

      if (isExplicitSave) {
        stopCallTimer(true);
        if ($('chk-auto-next') && $('chk-auto-next').checked) {
          setTimeout(function () { navigateLead(1); }, 350);
        }
      }
    } catch (err) {
      $('log-save-status').textContent = 'Error: ' + err.message;
    }
  }

  async function handleAudioUpload(file) {
    if (!file) return;
    var lead = getSelectedLead();
    if (!lead) return;

    $('log-save-status').textContent = 'Uploading audio...';
    try {
      var url = await Store.uploadCallRecording(lead.id, file);
      ui.pendingRecordingUrl = url;
      ui.pendingRecordingName = file.name;
      $('log-recording-url').value = url.indexOf('idb://') === 0 ? '' : url;
      await refreshAudioPlayer(url, file.name);
      await saveCurrentCallLog('Recording saved');
    } catch (err) {
      $('log-save-status').textContent = 'Upload failed: ' + err.message;
    }
  }

  // --- Lead Modal ---
  function openLeadModal(lead) {
    var isEdit = Boolean(lead);
    $('lead-modal-title').textContent = isEdit ? 'Edit Lead: ' + lead.companyName : 'Add New Customer Lead';
    $('f-id').value = isEdit ? lead.id : '';
    $('f-company').value = isEdit ? (lead.companyName || '') : '';
    $('f-phone').value = isEdit ? (lead.phone || '') : '';
    $('f-contact').value = isEdit ? (lead.contactPerson || '') : '';
    $('f-role').value = isEdit ? (lead.contactRole || '') : '';
    $('f-location').value = isEdit ? (lead.location || '') : '';
    $('f-pincode').value = isEdit ? (lead.pinCode || '') : '';
    $('f-category').value = isEdit ? (lead.buyerCategory || 'FPO') : 'FPO';
    $('f-volume').value = isEdit ? (lead.monthlyVolume || 15) : 15;
    $('f-product').value = isEdit ? (lead.product || 'Solid FOM') : 'Solid FOM';
    $('f-price').value = isEdit ? (lead.quotedPrice || '') : '';
    $('f-transport').value = isEdit ? (lead.transportTerms || 'Ex-Factory') : 'Ex-Factory';
    var state = Store.getState();
    $('f-agent').value = isEdit
      ? (lead.assignedAgent || '')
      : (state.user ? state.user.name.replace(/\s*\(.*\)$/, '') : '');
    $('f-status').value = isEdit ? (lead.callStatus || 'Follow-up Needed') : 'Follow-up Needed';
    $('f-followup').value = isEdit ? (lead.nextFollowUpDate || '') : todayIso();
    $('f-notes').value = isEdit ? (lead.callNotes || '') : '';

    $('lead-modal').classList.remove('hidden');
  }

  function closeLeadModal() {
    $('lead-modal').classList.add('hidden');
  }

  // --- Settings Modal ---
  function openSettingsModal() {
    var s = Store.loadSettings();
    $('s-gemini-key').value = s.geminiApiKey || '';
    $('s-gemini-model').value = s.geminiModel || AI.DEFAULT_MODEL;
    $('s-default-lang').value = s.defaultLanguage || 'Hinglish';
    $('s-drive-clientid').value = s.googleClientId || '';
    $('s-drive-foldername').value = s.driveFolderName || 'BioLink_Agritech_CRM';
    $('s-drive-folderid').value = s.driveFolderId || '';
    $('s-drive-status-text').textContent = Store.getState().driveConnected
      ? 'Connected (' + (Store.getState().driveStatus || 'synced') + ')'
      : 'Not connected';
    $('s-authorized-users').value = (s.authorizedUsers || [])
      .map(function (u) { return [u.email, u.name, u.role].join(', '); })
      .join('\n');

    var fb = s.firebaseConfig || {};
    $('s-fb-apikey').value = fb.apiKey || '';
    $('s-fb-authdomain').value = fb.authDomain || '';
    $('s-fb-projectid').value = fb.projectId || '';
    $('s-fb-bucket').value = fb.storageBucket || '';
    $('s-fb-sender').value = fb.messagingSenderId || '';
    $('s-fb-appid').value = fb.appId || '';

    $('settings-modal').classList.remove('hidden');
  }

  function closeSettingsModal() {
    $('settings-modal').classList.add('hidden');
  }

  function parseAuthorizedUsers(text) {
    var seen = {};
    var out = [];
    String(text || '')
      .split(/\r?\n/)
      .map(function (line) { return line.trim(); })
      .filter(Boolean)
      .forEach(function (line) {
        var parts = line.split(',').map(function (p) { return p.trim(); });
        var rawFirst = parts[0] || '';
        var colonParts = rawFirst.split(':').map(function (p) { return p.trim(); });
        var email = (colonParts[0] || '').toLowerCase();
        if (!email || email.indexOf('@') <= 0 || seen[email]) return;
        seen[email] = true;

        var rawRole = (parts[2] || colonParts[1] || parts[1] || 'agent').toLowerCase();
        var role = rawRole === 'admin' ? 'admin' : 'agent';
        var name = parts[1] && parts[1].indexOf(':') === -1 && parts[1].toLowerCase() !== 'admin' && parts[1].toLowerCase() !== 'agent'
          ? parts[1]
          : email;

        out.push({ email: email, name: name, role: role });
      });
    return out;
  }

  // --- App State Sync ---
  function renderAppState(state) {
    var isLocal = Store.isLocalHostEnvironment();
    var fbConfigured = Store.isFirebaseConfigured();
    var driveConfigured = Store.isGoogleDriveConfigured();
    var netlifyMode = state.mode === 'netlify' && state.netlifyAvailable;

    // Never expose demo quick login or pre-login Settings on live public domains
    if (isLocal && !netlifyMode) {
      $('auth-demo-box').classList.remove('hidden');
      $('btn-auth-settings').classList.remove('hidden');
    } else {
      $('auth-demo-box').classList.add('hidden');
      $('btn-auth-settings').classList.add('hidden');
    }

    if (netlifyMode) {
      $('btn-netlify-signin').classList.remove('hidden');
      $('btn-google-signin').classList.add('hidden');
      $('btn-drive-signin').classList.add('hidden');
      $('auth-mode-hint').textContent =
        'BioLink Shared Team Mode is active. Sign in with your authorized Google account to access the shared Drive CRM.';
    } else {
      $('btn-netlify-signin').classList.add('hidden');
      $('btn-google-signin').classList.remove('hidden');
      $('btn-drive-signin').classList.remove('hidden');
      $('auth-mode-hint').textContent = fbConfigured
        ? 'Firebase Google Sign-In is active. Only authorized BioLink emails can access leads.'
        : driveConfigured
          ? 'Google Drive OAuth is ready. Click "Sign in & Sync with Google Drive".'
          : isLocal
            ? 'Add Firebase Config or Google OAuth Client ID in Settings for Cloud Sync, or use Authorized Local Access below.'
            : 'Configuration required: set Firebase or Google Drive environment variables on Netlify (or js/config.js) so authorized agents can sign in.';
    }

    $('btn-google-signin').disabled = !fbConfigured;
    $('btn-drive-signin').disabled = !driveConfigured;

    if (!state.user) {
      $('auth-screen').classList.remove('hidden');
      $('app-shell').classList.add('hidden');
      return;
    }

    $('auth-screen').classList.add('hidden');
    $('app-shell').classList.remove('hidden');

    // Only Admins (or localhost testing) can access Settings after sign-in
    if (isLocal || state.user.role === 'admin') {
      $('btn-open-settings').classList.remove('hidden');
    } else {
      $('btn-open-settings').classList.add('hidden');
    }

    var modeLabel = state.mode === 'netlify'
      ? 'Netlify Shared Team'
      : state.mode === 'firebase'
        ? 'Firebase Live'
        : 'Local Mode';
    if (state.driveConnected) {
      modeLabel += state.driveStatus === 'syncing'
        ? ' + Drive Syncing...'
        : state.driveStatus === 'error'
          ? ' + Drive Error'
          : ' + Drive Synced';
    }
    $('sync-mode-pill').textContent = modeLabel;
    $('btn-drive-sync').textContent = state.mode === 'netlify'
      ? 'Refresh Leads'
      : state.driveConnected
        ? 'Sync Drive'
        : 'Connect Drive';
    $('user-badge').textContent = state.user.name + ' (' + state.user.role.toUpperCase() + ')';

    renderKpis(state.leads || []);
    if (ui.selectedLeadId) {
      var current = getSelectedLead();
      if (current) {
        // Only refresh header/KPIs without clobbering unsaved textarea typing if user is editing notes
        var activeEl = document.activeElement;
        if (!activeEl || (activeEl.id !== 'log-call-notes' && activeEl.id !== 'log-followup-date')) {
          renderCallingDashboard(current);
        }
      } else {
        closeCallingView();
      }
    } else {
      renderLeadsTable();
    }
  }

  // --- Event Binding ---
  function bindEvents() {
    // Auth buttons
    $('btn-netlify-signin').addEventListener('click', async function () {
      $('auth-error').classList.add('hidden');
      try {
        await Store.signInNetlifyTeam();
      } catch (err) {
        $('auth-error').textContent = err.message;
        $('auth-error').classList.remove('hidden');
      }
    });

    $('btn-google-signin').addEventListener('click', async function () {
      $('auth-error').classList.add('hidden');
      try {
        await Store.signInWithGoogle();
      } catch (err) {
        $('auth-error').textContent = err.message;
        $('auth-error').classList.remove('hidden');
      }
    });

    $('btn-drive-signin').addEventListener('click', async function () {
      $('auth-error').classList.add('hidden');
      try {
        await Store.connectGoogleDrive(true);
      } catch (err) {
        $('auth-error').textContent = err.message;
        $('auth-error').classList.remove('hidden');
      }
    });

    $('btn-drive-sync').addEventListener('click', async function () {
      if (Store.getState().mode === 'netlify') {
        try {
          await Store.refreshNetlifyLeads();
        } catch (err) {
          window.alert('Refresh failed: ' + err.message);
        }
        return;
      }
      if (!Store.isGoogleDriveConfigured()) {
        openSettingsModal();
        return;
      }
      try {
        if (Store.getState().driveConnected) {
          await Store.syncToDrive();
        } else {
          await Store.connectGoogleDrive(false);
        }
      } catch (err) {
        window.alert('Google Drive sync error: ' + err.message);
      }
    });

    $('btn-demo-signin').addEventListener('click', function () {
      $('auth-error').classList.add('hidden');
      try {
        Store.signInDemo($('demo-email-input').value);
      } catch (err) {
        $('auth-error').textContent = err.message;
        $('auth-error').classList.remove('hidden');
      }
    });

    document.querySelectorAll('.demo-quick-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $('auth-error').classList.add('hidden');
        try {
          Store.signInDemo(btn.dataset.email);
        } catch (err) {
          $('auth-error').textContent = err.message;
          $('auth-error').classList.remove('hidden');
        }
      });
    });

    $('btn-auth-settings').addEventListener('click', openSettingsModal);
    $('btn-open-settings').addEventListener('click', openSettingsModal);
    $('btn-signout').addEventListener('click', function () { Store.signOut(); });

    // Top actions
    $('btn-add-lead').addEventListener('click', function () { openLeadModal(null); });
    $('btn-import-csv').addEventListener('click', function () { $('csv-import-input').click(); });
    $('csv-import-input').addEventListener('change', async function () {
      var file = this.files && this.files[0];
      if (!file) return;
      try {
        var text = await file.text();
        var count = await Store.importLeadsCsv(text);
        window.alert('Imported ' + count + ' lead(s) successfully.');
      } catch (err) {
        window.alert('CSV Import failed: ' + err.message);
      } finally {
        this.value = '';
      }
    });
    $('btn-export-csv').addEventListener('click', function () {
      var csv = Store.exportLeadsCsv();
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'biolink-leads-' + todayIso() + '.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });

    // Preset Tabs & Start Calling Queue
    document.querySelectorAll('.preset-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        ui.activePreset = tab.dataset.preset || 'all';
        document.querySelectorAll('.preset-tab').forEach(function (t) {
          t.classList.toggle('active', t === tab);
        });
        renderLeadsTable();
      });
    });
    $('btn-start-queue').addEventListener('click', startCallingQueue);

    // Filters
    ['filter-search', 'filter-status', 'filter-product', 'filter-exact-date'].forEach(function (id) {
      $(id).addEventListener('input', renderLeadsTable);
      $(id).addEventListener('change', renderLeadsTable);
    });

    $('filter-date-preset').addEventListener('change', function () {
      if (this.value === 'exact') {
        $('filter-exact-date-wrap').classList.remove('hidden');
      } else {
        $('filter-exact-date-wrap').classList.add('hidden');
      }
      renderLeadsTable();
    });

    $('btn-reset-filters').addEventListener('click', function () {
      ui.activePreset = 'all';
      document.querySelectorAll('.preset-tab').forEach(function (t) {
        t.classList.toggle('active', t.dataset.preset === 'all');
      });
      $('filter-search').value = '';
      $('filter-status').value = '';
      $('filter-product').value = '';
      $('filter-date-preset').value = '';
      $('filter-exact-date').value = '';
      $('filter-exact-date-wrap').classList.add('hidden');
      renderLeadsTable();
    });

    // Table click delegation
    $('leads-tbody').addEventListener('click', function (e) {
      if (e.target.closest('.js-stop-prop')) return;
      var row = e.target.closest('tr[data-lead-id]');
      if (row) openCallingView(row.dataset.leadId);
    });

    // Calling header navigation & timer
    $('btn-back-leads').addEventListener('click', closeCallingView);
    $('btn-prev-lead').addEventListener('click', function () { navigateLead(-1); });
    $('btn-next-lead').addEventListener('click', function () { navigateLead(1); });
    $('btn-toggle-timer').addEventListener('click', toggleCallTimer);
    $('btn-tel-call').addEventListener('click', function () { startCallTimer(); });
    $('btn-edit-current-lead').addEventListener('click', function () {
      var lead = getSelectedLead();
      if (lead) openLeadModal(lead);
    });
    $('btn-delete-current-lead').addEventListener('click', async function () {
      var lead = getSelectedLead();
      if (!lead) return;
      if (window.confirm('Delete lead "' + lead.companyName + '"?')) {
        await Store.deleteLead(lead.id);
        closeCallingView();
      }
    });

    // Copy WhatsApp Specs & AI Pitch + Voice Playback
    $('btn-copy-wa-specs').addEventListener('click', async function () {
      var lead = getSelectedLead();
      if (!lead) return;
      var text = Specs.buildWhatsAppSpecsMessage(lead);
      try {
        await navigator.clipboard.writeText(text);
        this.textContent = 'Copied!';
        var self = this;
        setTimeout(function () { self.textContent = 'Copy Specs'; }, 1500);
      } catch (e) {
        window.prompt('Copy WhatsApp Specs text:', text);
      }
    });

    $('btn-copy-ai-pitch').addEventListener('click', async function () {
      var text = $('ai-opening-pitch').textContent || '';
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        this.textContent = 'Copied!';
        var self = this;
        setTimeout(function () { self.textContent = 'Copy Pitch'; }, 1500);
      } catch (e) {
        window.prompt('Copy Opening Pitch:', text);
      }
    });

    $('btn-listen-pitch').addEventListener('click', function () {
      var text = $('ai-opening-pitch').textContent || '';
      var lang = $('ai-language').value || 'Hinglish';
      if (AI.speakText(text, lang)) {
        $('btn-stop-listen').classList.remove('hidden');
      }
    });
    $('btn-stop-listen').addEventListener('click', function () {
      AI.stopSpeaking();
      $('btn-stop-listen').classList.add('hidden');
    });

    $('ai-language').addEventListener('change', function () {
      this.dataset.userTouched = '1';
      var lead = getSelectedLead();
      if (!lead) return;
      var prod = Specs.getProduct(lead.product);
      var cacheKey = lead.id + '_' + this.value;
      if (!ui.aiCache[cacheKey]) {
        ui.aiCache[cacheKey] = AI.generateFallbackScript(lead, prod, this.value);
      }
      renderAiResult(ui.aiCache[cacheKey]);
    });

    $('btn-generate-ai').addEventListener('click', handleGenerateAi);

    // Instant Live Buyer Q&A Copilot
    $('qa-quick-chips').addEventListener('click', function (e) {
      var chip = e.target.closest('.js-qa-chip');
      if (!chip) return;
      var item = AI.QUICK_QUESTIONS[Number(chip.dataset.idx)];
      if (item) handleAskQuestion(item.query);
    });
    $('btn-ask-ai').addEventListener('click', function () {
      handleAskQuestion();
    });
    $('qa-question-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAskQuestion();
      }
    });
    $('btn-listen-qa').addEventListener('click', function () {
      var text = $('qa-answer-text').textContent || '';
      AI.speakText(text, $('ai-language').value || 'Hinglish');
    });
    $('btn-copy-qa').addEventListener('click', async function () {
      var text = $('qa-answer-text').textContent || '';
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        this.textContent = 'Copied!';
        var self = this;
        setTimeout(function () { self.textContent = 'Copy'; }, 1500);
      } catch (e) {
        window.prompt('Copy Spoken Reply:', text);
      }
    });

    // Quick Note Chips
    $('quick-note-chips').addEventListener('click', function (e) {
      var chip = e.target.closest('.js-note-chip');
      if (!chip) return;
      var box = $('log-call-notes');
      var tag = chip.dataset.note || chip.textContent;
      box.value = box.value.trim() ? box.value.trim() + '; ' + tag : tag;
      box.focus();
    });

    // Right Pane Outcome Buttons
    document.querySelectorAll('.outcome-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.pendingStatus = btn.dataset.status;
        syncOutcomeButtons(ui.pendingStatus);
        saveCurrentCallLog('Outcome updated: ' + ui.pendingStatus);
      });
    });

    // Audio Upload & Drive Link
    var dropzone = $('audio-dropzone');
    var fileInput = $('audio-file-input');

    dropzone.addEventListener('click', function () { fileInput.click(); });
    dropzone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener('dragover', function (e) {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', function () {
      dropzone.classList.remove('dragover');
    });
    dropzone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleAudioUpload(e.dataTransfer.files[0]);
      }
    });
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) {
        handleAudioUpload(fileInput.files[0]);
        fileInput.value = '';
      }
    });

    $('btn-apply-recording-url').addEventListener('click', async function () {
      var rawUrl = $('log-recording-url').value.trim();
      ui.pendingRecordingUrl = rawUrl;
      ui.pendingRecordingName = rawUrl ? 'Linked Audio Recording' : '';
      await refreshAudioPlayer(rawUrl, ui.pendingRecordingName);
      await saveCurrentCallLog('Recording link saved');
    });

    $('btn-clear-recording').addEventListener('click', async function () {
      ui.pendingRecordingUrl = '';
      ui.pendingRecordingName = '';
      $('log-recording-url').value = '';
      await refreshAudioPlayer('', '');
      await saveCurrentCallLog('Recording removed');
    });

    $('btn-save-call-log').addEventListener('click', function () {
      saveCurrentCallLog('Call log saved', true);
    });

    // Lead Modal
    $('btn-close-lead-modal').addEventListener('click', closeLeadModal);
    $('btn-cancel-lead-modal').addEventListener('click', closeLeadModal);
    $('lead-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var existing = $('f-id').value
        ? (Store.getState().leads || []).find(function (l) { return l.id === $('f-id').value; })
        : null;

      var payload = Object.assign({}, existing || {}, {
        id: $('f-id').value || undefined,
        companyName: $('f-company').value.trim(),
        phone: $('f-phone').value.trim(),
        contactPerson: $('f-contact').value.trim(),
        contactRole: $('f-role').value.trim(),
        location: $('f-location').value.trim(),
        pinCode: $('f-pincode').value.trim(),
        buyerCategory: $('f-category').value,
        monthlyVolume: Number($('f-volume').value) || 15,
        product: $('f-product').value,
        quotedPrice: $('f-price').value ? Number($('f-price').value) : '',
        transportTerms: $('f-transport').value,
        assignedAgent: $('f-agent').value.trim(),
        callStatus: $('f-status').value,
        nextFollowUpDate: $('f-followup').value,
        callNotes: $('f-notes').value.trim()
      });

      var saved = await Store.saveLead(payload);
      closeLeadModal();
      if (ui.selectedLeadId === saved.id) {
        renderCallingDashboard(saved);
      } else {
        renderLeadsTable();
      }
    });

    // Settings Modal
    $('btn-close-settings-modal').addEventListener('click', closeSettingsModal);
    $('btn-cancel-settings-modal').addEventListener('click', closeSettingsModal);
    $('btn-parse-fb-snippet').addEventListener('click', function () {
      var raw = $('s-fb-snippet').value || '';
      var keys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
      var fieldIds = {
        apiKey: 's-fb-apikey',
        authDomain: 's-fb-authdomain',
        projectId: 's-fb-projectid',
        storageBucket: 's-fb-bucket',
        messagingSenderId: 's-fb-sender',
        appId: 's-fb-appid'
      };
      var matched = 0;
      keys.forEach(function (k) {
        var rx = new RegExp('["\']?' + k + '["\']?\\s*:\\s*["\']([^"\']+)["\']', 'i');
        var m = raw.match(rx);
        if (m && m[1]) {
          $(fieldIds[k]).value = m[1].trim();
          matched++;
        }
      });
      if (!matched) {
        window.alert('Could not detect Firebase keys. Paste the firebaseConfig object from Firebase Console.');
      }
    });
    function collectSettingsForm() {
      return {
        geminiApiKey: $('s-gemini-key').value.trim(),
        geminiModel: $('s-gemini-model').value.trim() || AI.DEFAULT_MODEL,
        defaultLanguage: $('s-default-lang').value || 'Hinglish',
        googleClientId: $('s-drive-clientid').value.trim(),
        driveFolderName: $('s-drive-foldername').value.trim() || 'BioLink_Agritech_CRM',
        driveFolderId: $('s-drive-folderid').value.trim(),
        authorizedUsers: parseAuthorizedUsers($('s-authorized-users').value),
        firebaseConfig: {
          apiKey: $('s-fb-apikey').value.trim(),
          authDomain: $('s-fb-authdomain').value.trim(),
          projectId: $('s-fb-projectid').value.trim(),
          storageBucket: $('s-fb-bucket').value.trim(),
          messagingSenderId: $('s-fb-sender').value.trim(),
          appId: $('s-fb-appid').value.trim()
        }
      };
    }

    $('btn-settings-connect-drive').addEventListener('click', async function () {
      var nextSettings = collectSettingsForm();
      Store.saveSettings(nextSettings);
      $('s-drive-status-text').textContent = 'Connecting...';
      try {
        await Store.connectGoogleDrive(!Store.getState().user);
        $('s-drive-status-text').textContent = 'Connected & Synced!';
      } catch (err) {
        $('s-drive-status-text').textContent = 'Error: ' + err.message;
      }
    });

    $('btn-settings-pull-drive').addEventListener('click', async function () {
      var nextSettings = collectSettingsForm();
      Store.saveSettings(nextSettings);
      $('s-drive-status-text').textContent = 'Pulling...';
      try {
        var list = await Store.pullFromDrive();
        $('s-drive-status-text').textContent = 'Pulled ' + list.length + ' leads from Drive.';
      } catch (err) {
        $('s-drive-status-text').textContent = 'Error: ' + err.message;
      }
    });

    $('settings-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var nextSettings = collectSettingsForm();

      var wasFb = Store.isFirebaseConfigured();
      Store.saveSettings(nextSettings);
      closeSettingsModal();
      var isFb = Store.isFirebaseConfigured(nextSettings);
      if (wasFb !== isFb || isFb) {
        await Store.init();
      }
    });

    $('btn-seed-sample').addEventListener('click', async function () {
      await Store.seedSampleLeadsToStore();
      closeSettingsModal();
    });
  }

  // --- Bootstrap ---
  document.addEventListener('DOMContentLoaded', function () {
    bindEvents();
    Store.subscribe(renderAppState);
    Store.init();
  });
})();
