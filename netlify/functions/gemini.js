/**
 * BioLink Agritech CRM - Shared Gemini AI Pitch & Instant Q&A Generator (Netlify Function)
 * Keeps GEMINI_API_KEY server-side so all authorized agents get live AI scripts & answers.
 */
'use strict';

const { json, verifyCaller } = require('../lib/google');

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed.' });
  }

  try {
    await verifyCaller(event);

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return json(501, { error: 'GEMINI_API_KEY is not configured in Netlify Environment Variables.' });
    }

    const body = JSON.parse(event.body || '{}');
    const mode = body.mode === 'qa' ? 'qa' : 'script';
    const prompt = String(body.prompt || '').trim();
    if (!prompt) {
      return json(400, { error: 'Missing prompt.' });
    }

    const model = String(body.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
    const endpoint =
      'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(model) +
      ':generateContent?key=' +
      encodeURIComponent(apiKey);

    const schema =
      mode === 'qa'
        ? {
            type: 'OBJECT',
            properties: {
              answer: { type: 'STRING' },
              followUpTip: { type: 'STRING' }
            },
            required: ['answer', 'followUpTip']
          }
        : {
            type: 'OBJECT',
            properties: {
              openingPitch: { type: 'STRING' },
              stages: {
                type: 'OBJECT',
                properties: {
                  greeting: { type: 'STRING' },
                  valueHook: { type: 'STRING' },
                  trialClose: { type: 'STRING' }
                },
                required: ['greeting', 'valueHook', 'trialClose']
              },
              objections: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    objection: { type: 'STRING' },
                    reply: { type: 'STRING' }
                  },
                  required: ['objection', 'reply']
                }
              }
            },
            required: ['openingPitch', 'stages', 'objections']
          };

    const payload = {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
        responseSchema: schema
      }
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const txt = await res.text();
      return json(res.status, { error: 'Gemini API error (' + res.status + '): ' + txt.slice(0, 220) });
    }

    const data = await res.json();
    const text =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] &&
      data.candidates[0].content.parts[0].text;

    if (!text) {
      return json(502, { error: 'Gemini returned an empty response.' });
    }

    const parsed = JSON.parse(text);
    if (mode === 'qa') {
      return json(200, {
        source: 'gemini',
        model,
        answer: parsed.answer || '',
        followUpTip: parsed.followUpTip || ''
      });
    }

    return json(200, {
      source: 'gemini',
      model,
      openingPitch: parsed.openingPitch || '',
      stages: parsed.stages || null,
      objections: Array.isArray(parsed.objections) ? parsed.objections.slice(0, 4) : []
    });
  } catch (err) {
    return json(err.statusCode || 500, { error: err.message || 'Internal server error' });
  }
};
