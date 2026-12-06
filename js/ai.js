/**
 * BioLink Agritech Solutions - Gemini AI Call Script & Q&A Generator
 */
window.BioLinkAI = (function () {
  'use strict';

  var DEFAULT_MODEL = 'gemini-2.5-flash';

  function buildPrompt(lead, productInfo, language) {
    var specsSummary = productInfo.specs
      .map(function (s) { return s.param + ': ' + s.value; })
      .join('; ');

    return [
      'You are an expert B2B agri-commodities telecalling coach for BioLink Agritech Solutions in India.',
      'Generate a crisp, persuasive telecalling script and objection-handling Q&A for an agent calling a prospect.',
      '',
      'LANGUAGE REQUIREMENT: Write the openingPitch and all 3 objections + replies strictly in ' + language + '.',
      language === 'Hinglish'
        ? '(Hinglish = natural conversational Hindi-English mix written in Latin script, e.g., "Namaste Rajesh ji, main BioLink Agritech se bol raha hoon...")'
        : language === 'Hindi'
          ? '(Hindi = natural, respectful Devanagari Hindi script suitable for B2B agri buyers.)'
          : '(English = clear, crisp Indian B2B business English.)',
      '',
      'LEAD DETAILS:',
      '- Company / Buyer: ' + (lead.companyName || 'Prospect'),
      '- Contact Person & Role: ' + (lead.contactPerson || 'Procurement Head') + ' (' + (lead.contactRole || 'Decision Maker') + ')',
      '- Buyer Category: ' + (lead.buyerCategory || 'Trader'),
      '- Location & Pin Code: ' + (lead.location || 'India') + ' (PIN: ' + (lead.pinCode || 'N/A') + ')',
      '- Monthly Volume: ' + (lead.monthlyVolume || '15') + ' Tonnes/month',
      '- Product: ' + productInfo.name,
      '- Quoted Rate: Rs. ' + (lead.quotedPrice || 'Competitive') + ' per Tonne (MOQ: ' + productInfo.moq + ')',
      '- Transport Terms: ' + (lead.transportTerms || 'Ex-Factory'),
      '- Packing & Dispatch: ' + productInfo.packing,
      '- Key Lab Test Report (' + productInfo.labReportId + '): ' + specsSummary,
      '',
      'INSTRUCTIONS:',
      '1. openingPitch: 3-5 sentences addressing the buyer by name/category, highlighting the specific product, quoted rate, MOQ (15 Tonnes), transport terms, and key lab spec advantage (e.g., Organic Carbon >14%, Moisture <25% for Solid FOM, or Protein/Brix for DDGS/Molasses).',
      '2. objections: Exactly 3 realistic buyer objections tailored to their Buyer Category (' + (lead.buyerCategory || 'Trader') + '), Transport Terms (' + (lead.transportTerms || 'Ex-Factory') + '), and Location (' + (lead.location || 'India') + '), each with a persuasive reply citing the Lab Test Sheet and direct truck loading.',
      'Return valid JSON matching the requested schema.'
    ].join('\n');
  }

  function generateFallbackScript(lead, productInfo, language) {
    var name = lead.contactPerson || 'Sir';
    var company = lead.companyName || 'aapki company';
    var rate = lead.quotedPrice ? 'Rs. ' + Number(lead.quotedPrice).toLocaleString('en-IN') + '/Ton' : 'best factory rate';
    var transport = lead.transportTerms || 'Ex-Factory';
    var location = lead.location || 'aapke area';
    var keySpec = productInfo.specs[0] ? productInfo.specs[0].param + ' ' + productInfo.specs[0].value : '';
    var secondSpec = productInfo.specs[1] ? productInfo.specs[1].param + ' ' + productInfo.specs[1].value : '';

    if (language === 'Hindi') {
      return {
        source: 'offline',
        language: language,
        openingPitch:
          'नमस्ते ' + name + ' जी, मैं BioLink Agritech Solutions से बात कर रहा हूँ। ' +
          company + ' (' + location + ') की ' + (lead.monthlyVolume || '15') + ' टन मासिक आवश्यकता के लिए हमारे पास ' +
          productInfo.shortName + ' का नया लैब-प्रमाणित स्टॉक उपलब्ध है। ' +
          'हमारा रेट ' + rate + ' (' + transport + ', MOQ 15 टन) है, जिसमें ' + keySpec + ' और ' + secondSpec + ' प्रमाणित है। ' +
          'क्या मैं आपको अभी WhatsApp पर लैब टेस्ट रिपोर्ट (COA) भेज दूँ?',
        objections: [
          {
            objection: transport === 'Ex-Factory' || transport === 'Extra as Actuals'
              ? 'ट्रांसपोर्ट अलग से क्यों है? हमें डिलीवर्ड रेट चाहिए।'
              : 'क्या आप 15 टन से कम ट्रायल लॉट भेज सकते हैं?',
            reply: transport === 'Ex-Factory' || transport === 'Extra as Actuals'
              ? 'जी बिल्कुल, Ex-Factory रेट रखने से आप अपने लोकल ट्रांसपोर्टर से सबसे कम भाड़े में सीधी ट्रक लोडिंग करवा सकते हैं। अगर आप चाहें तो हम ' + location + ' (PIN ' + (lead.pinCode || '') + ') के लिए हमारे पैनल ट्रांसपोर्टर से सबसे सस्ता FOR रेट भी कोट कर सकते हैं।'
              : 'सीधी प्लांट लोडिंग में प्रति टन भाड़ा कम रखने के लिए 15 टन (1 ट्रक) MOQ सबसे किफायती पड़ता है। पहले ऑर्डर से पहले हम आपको पूरा लैब टेस्ट सर्टिफिकेट (' + productInfo.labReportId + ') और सैंपल भेज देंगे।'
          },
          {
            objection: 'बिना फिजिकल सैंपल देखे हम क्वालिटी पर भरोसा कैसे करें?',
            reply: 'हम हर लॉट के साथ NABL/FCO मानक की लैब रिपोर्ट (' + keySpec + ', ' + secondSpec + ') देते हैं और लोडिंग के समय लाइव वीडियो व कांटा पर्ची साझा करते हैं। मैं अभी आपको WhatsApp पर पिछली बैच की COA रिपोर्ट भेज रहा हूँ।'
          },
          {
            objection: 'लोकल सप्लायर इससे सस्ता दे रहा है।',
            reply: 'सस्ते माल में अक्सर नमी (Moisture) ज़्यादा होती है जिससे असली पोषक तत्व कम मिलते हैं। हमारा ' + productInfo.shortName + ' ' + keySpec + ' के साथ आता है, यानी प्रति टन शुद्ध गुणवत्ता और शून्य पैकेजिंग झंझट।'
          }
        ]
      };
    }

    if (language === 'English') {
      return {
        source: 'offline',
        language: language,
        openingPitch:
          'Hello ' + name + ', calling from BioLink Agritech Solutions regarding ' + company + '\'s monthly requirement in ' + location + '. ' +
          'We supply lab-certified ' + productInfo.name + ' at ' + rate + ' (' + transport + ', MOQ ' + productInfo.moq + '). ' +
          'Our current batch guarantees ' + keySpec + ' and ' + secondSpec + ' with direct plant loading and zero packaging hassle. ' +
          'May I share our Lab Test Sheet (' + productInfo.labReportId + ') on WhatsApp right now?',
        objections: [
          {
            objection: transport === 'FOR/Delivered'
              ? 'Can we start with less than 15 Tonnes for a trial?'
              : 'Why is transportation ' + transport + ' instead of delivered?',
            reply: transport === 'FOR/Delivered'
              ? 'A 15-Tonne minimum truckload minimizes per-ton freight to ' + location + ' so your landed cost stays competitive. We will share our lab COA and dispatch video before loading, and can arrange a small courier sample first.'
              : 'Quoting ' + transport + ' keeps our factory price transparent so you pay zero markup on freight. We can also arrange verified fleet quotes to ' + location + ' (PIN ' + (lead.pinCode || 'your area') + ') so you see the exact landed cost.'
          },
          {
            objection: 'How do we verify quality before releasing payment for 15 Tonnes?',
            reply: 'Every dispatch includes our batch Lab Test Report (' + keySpec + ', ' + secondSpec + '), weighbridge slip, and live truck-loading photos/video. As a ' + (lead.buyerCategory || 'bulk buyer') + ', you get full traceability from plant gate to delivery.'
          },
          {
            objection: 'Local suppliers are quoting Rs. 300-500/Ton lower.',
            reply: 'Lower quotes typically carry higher moisture or lower active content, increasing your effective cost per unit. With our verified ' + keySpec + ' and ' + secondSpec + ', your yield per ton is consistently higher.'
          }
        ]
      };
    }

    // Default: Hinglish
    return {
      source: 'offline',
      language: 'Hinglish',
      openingPitch:
        'Namaste ' + name + ' ji, main BioLink Agritech Solutions se bol raha hoon. ' +
        company + ' (' + location + ') ke ' + (lead.monthlyVolume || '15') + ' Ton/month requirement ke liye hamare paas fresh lab-tested ' +
        productInfo.shortName + ' ready hai. ' +
        'Rate ' + rate + ' (' + transport + ', MOQ ' + productInfo.moq + ') hai, jisme ' + keySpec + ' aur ' + secondSpec + ' certified milta hai — direct truck loading ke saath. ' +
        'Kya main aapko abhi WhatsApp par iski Lab Test Sheet (COA) bhej doon?',
      objections: [
        {
          objection: transport === 'FOR/Delivered'
            ? 'Pehle trial ke liye 15 Ton se kam mil sakta hai kya?'
            : 'Transport ' + transport + ' kyun hai? Humein FOR delivered rate chahiye.',
          reply: transport === 'FOR/Delivered'
            ? 'Sir, 15 Ton (ek full truck) se aapka per-ton bhaada ' + location + ' tak sabse kam padta hai. Trust ke liye hum pehle Lab Test Report (' + productInfo.labReportId + ') aur live plant loading video share karte hain, aur agar aap chahein toh courier se physical sample bhi bhej sakte hain.'
            : 'Sir, ' + transport + ' rakhne se aapko genuine factory rate milta hai bina kisi hidden freight margin ke. Agar aap chahein toh hum ' + location + ' (PIN ' + (lead.pinCode || 'area') + ') ke liye apne transporter se exact FOR rate nikalwa kar aapko WhatsApp kar dete hain.'
        },
        {
          objection: 'Bina physical sample dekhe hum quality par trust kaise karein?',
          reply: 'Bilkul valid point hai sir. Hum har batch ke saath certified Lab Test Sheet (' + keySpec + ', ' + secondSpec + ') dete hain, plus truck loading ke time live video aur kanta parchi share hoti hai. Main abhi WhatsApp par COA PDF/summary bhej raha hoon.'
        },
        {
          objection: 'Market mein local supplier thoda sasta de raha hai.',
          reply: 'Sir, saste maal mein aksar moisture zyada aur ' + (productInfo.specs[0] ? productInfo.specs[0].param : 'quality') + ' kam hota hai, jisse aapki effective cost badh jaati hai. Hamara ' + productInfo.shortName + ' ' + keySpec + ' guaranteed specification ke saath aata hai — ek baar Lab Report compare kar lijiye.'
        }
      ]
    };
  }

  async function generateCallScript(lead, productInfo, language, apiKey, modelName, netlifyAuthToken) {
    var cleanKey = String(apiKey || '').trim();
    var model = String(modelName || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
    var prompt = buildPrompt(lead, productInfo, language);

    if (netlifyAuthToken) {
      var nfRes = await fetch('/.netlify/functions/gemini', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + netlifyAuthToken
        },
        body: JSON.stringify({ prompt: prompt, model: model })
      });
      if (nfRes.ok) {
        var nfData = await nfRes.json();
        return {
          source: 'gemini',
          model: nfData.model || model,
          language: language,
          openingPitch: nfData.openingPitch || '',
          objections: Array.isArray(nfData.objections) ? nfData.objections.slice(0, 3) : []
        };
      }
      if (!cleanKey) {
        var nfErr = await nfRes.text();
        throw new Error('Netlify Gemini error (' + nfRes.status + '): ' + nfErr.slice(0, 180));
      }
    }

    if (!cleanKey) {
      return generateFallbackScript(lead, productInfo, language);
    }

    var endpoint =
      'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(model) +
      ':generateContent?key=' +
      encodeURIComponent(cleanKey);

    var payload = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        temperature: 0.6,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            openingPitch: { type: 'STRING' },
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
          required: ['openingPitch', 'objections']
        }
      }
    };

    var res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      var errText = await res.text();
      throw new Error('Gemini API error (' + res.status + '): ' + errText.slice(0, 220));
    }

    var data = await res.json();
    var text =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] &&
      data.candidates[0].content.parts[0].text;

    if (!text) {
      throw new Error('Gemini returned an empty response.');
    }

    var parsed = JSON.parse(text);
    return {
      source: 'gemini',
      model: model,
      language: language,
      openingPitch: parsed.openingPitch || '',
      objections: Array.isArray(parsed.objections) ? parsed.objections.slice(0, 3) : []
    };
  }

  return {
    DEFAULT_MODEL: DEFAULT_MODEL,
    generateCallScript: generateCallScript,
    generateFallbackScript: generateFallbackScript
  };
})();
