/**
 * BioLink Agritech Solutions - All-Free Humanified AI Pitch & All-Rounder Q&A Copilot
 * Works 100% free out of the box with zero API keys required, and seamlessly upgrades
 * with Gemini Free Tier whenever Netlify GEMINI_API_KEY or a client key is available.
 */
window.BioLinkAI = (function () {
  'use strict';

  var DEFAULT_MODEL = 'gemini-2.5-flash';

  var QUICK_QUESTIONS = [
    { label: 'Rate thoda kam karo / Discount?', query: 'Can you reduce the price or give a discount?' },
    { label: '15 Ton se kam trial milega?', query: 'Can we start with a small trial order less than 15 tonnes?' },
    { label: 'Credit / Payment terms kya hai?', query: 'What are your payment and credit terms?' },
    { label: 'Quality & Lab proof kaise maan lein?', query: 'How do we trust the quality and lab test report before paying?' },
    { label: 'FOR / Transport cost kitna padega?', query: 'Why is transport separate and what will delivery cost to our pin code?' },
    { label: 'Dispatch & delivery time?', query: 'How fast can you dispatch and deliver the truck?' },
    { label: 'Physical sample bhejoge?', query: 'Can you send a physical sample first?' },
    { label: 'Local supplier sasta de raha hai', query: 'Our local supplier is quoting a cheaper price.' },
    { label: 'Usage, dosage & crop/feed benefit?', query: 'How is this product used and what are the exact benefits?' }
  ];

  function getCategoryContext(category, productShort, language) {
    var cat = String(category || 'Trader');
    if (language === 'Hindi') {
      if (cat === 'FPO') return 'आपके FPO क्लस्टर के किसानों की बेहतर उपज और FCO मानक सब्सिडी-योग्य गुणवत्ता के लिए';
      if (cat === 'Tea Estate') return 'चाय बागान की मिट्टी में ह्यूमस, नमी और पत्तियों की पैदावार बढ़ाने के लिए';
      if (cat === 'Orchard Farmer') return 'बागवानी में जड़ों की मजबूती और फल की चमक व आकार बढ़ाने के लिए';
      if (cat === 'Industrial Buyer') return 'आपके प्लांट के नियमित उत्पादन और लैब-प्रमाणित बैच कंसिस्टेंसी के लिए';
      return 'आपके थोक नेटवर्क में तेज़ बिक्री और अच्छे मार्जिन के लिए';
    }
    if (language === 'English') {
      if (cat === 'FPO') return 'for your FPO cluster farmers looking for FCO-compliant, high-carbon soil nutrition';
      if (cat === 'Tea Estate') return 'for your tea estate soil humus, moisture retention, and flush productivity';
      if (cat === 'Orchard Farmer') return 'for stronger orchard root zones, better fruit setting, and export-grade yield';
      if (cat === 'Industrial Buyer') return 'for consistent plant formulation with verified batch-to-batch lab specs';
      return 'for fast wholesale movement and reliable distributor margins in your belt';
    }
    // Hinglish
    if (cat === 'FPO') return 'aapke FPO cluster ke kisanon ko FCO-certified high-yield input dene ke liye';
    if (cat === 'Tea Estate') return 'aapke tea estate ki mitti mein humus aur moisture retention badhane ke liye';
    if (cat === 'Orchard Farmer') return 'aapke orchard mein root health aur fruit quality improve karne ke liye';
    if (cat === 'Industrial Buyer') return 'aapke plant ke regular batch production aur lab-tested consistency ke liye';
    return 'aapke wholesale network mein fast repeat demand aur ache margin ke liye';
  }

  function getProductBenefitLine(productKey, language) {
    if (language === 'Hindi') {
      if (productKey === 'Solid FOM') return '100% खरपतवार-मुक्त, थर्मोफिलिक फर्मंटेड खाद जिसमें Organic Carbon 14%+ और Moisture 25% से कम है।';
      if (productKey === 'Corn DDGS') return '44-46% क्रूड प्रोटीन और कम एफ्लाटॉक्सिन वाला गोल्डन ग्रेन DDGS, जो पशु व पोल्ट्री आहार की लागत घटाता है।';
      if (productKey === 'Rice DDGS') return '45-48% बाईपास प्रोटीन से भरपूर Rice DDGS, डेयरी और एक्वा फीड के लिए सबसे किफायती।';
      if (productKey === 'Molasses') return '80-85° Brix और 44-48% शुगर वाला गाढ़ा शीरा, फीड बाइंडर और बायो-फर्मंटेशन के लिए उत्तम।';
      return 'हिमालयी Sea Buckthorn पल्प/पोमेस जिसमें 350-600 mg/100g विटामिन C और प्राकृतिक ओमेगा तत्व हैं।';
    }
    if (language === 'English') {
      if (productKey === 'Solid FOM') return '100% weed-free thermophilic fermented manure with >14% Organic Carbon and <25% moisture.';
      if (productKey === 'Corn DDGS') return 'Golden grain Corn DDGS with 44-46% crude protein and <20 ppb aflatoxin for lower feed cost per kg.';
      if (productKey === 'Rice DDGS') return 'High bypass-protein Rice DDGS (45-48% protein) ideal for dairy, poultry, and aqua feed formulations.';
      if (productKey === 'Molasses') return 'High-Brix (80-85 deg) dense cane molasses with 44-48% fermentable sugars for feed and bio-plants.';
      return 'Himalayan Sea Buckthorn rich in 350-600 mg/100g Vitamin C and natural Omega bio-actives.';
    }
    if (productKey === 'Solid FOM') return '100% weed-free fermented manure hai jisme Organic Carbon 14% se zyada aur Moisture 25% se kam rehta hai.';
    if (productKey === 'Corn DDGS') return '44-46% crude protein aur <20 ppb aflatoxin wala golden Corn DDGS hai, jo feed formulation ki cost kam karta hai.';
    if (productKey === 'Rice DDGS') return '45-48% bypass protein wala Rice DDGS hai, dairy aur poultry feed mills ke liye sabse badiya option.';
    if (productKey === 'Molasses') return '80-85 degree Brix aur 44-48% TRS sugar wala gaadha molasses hai, cattle feed aur fermentation ke liye best.';
    return 'Himalayan Sea Buckthorn hai jisme 350-600 mg/100g natural Vitamin C aur Omega bio-actives milte hain.';
  }

  function buildPrompt(lead, productInfo, language) {
    var specsSummary = productInfo.specs
      .map(function (s) { return s.param + ': ' + s.value; })
      .join('; ');

    return [
      'You are an experienced, warm, persuasive Indian B2B agritech sales advisor calling on behalf of BioLink Agritech Solutions.',
      'Write natural, conversational, humanified spoken dialogue—NOT robotic bullet points.',
      'LANGUAGE: Strictly ' + language + ' (' +
        (language === 'Hinglish'
          ? 'natural Indian phone Hinglish in Latin script like a polite senior sales manager speaking on phone'
          : language === 'Hindi'
            ? 'natural respectful spoken Hindi in Devanagari'
            : 'warm, crisp Indian B2B English') + ').',
      '',
      'BUYER PROFILE:',
      '- Company: ' + (lead.companyName || 'Prospect'),
      '- Contact: ' + (lead.contactPerson || 'Sir/Ma\'am') + ' (' + (lead.contactRole || 'Decision Maker') + ')',
      '- Category: ' + (lead.buyerCategory || 'Trader'),
      '- Location & PIN: ' + (lead.location || 'India') + ' (PIN ' + (lead.pinCode || 'N/A') + ')',
      '- Monthly Volume: ' + (lead.monthlyVolume || 15) + ' Tonnes/month',
      '- Product: ' + productInfo.name,
      '- Quoted Rate: Rs. ' + (lead.quotedPrice || 'Competitive') + '/Ton (MOQ: ' + productInfo.moq + ')',
      '- Transport: ' + (lead.transportTerms || 'Ex-Factory') + ' | ' + productInfo.packing,
      '- Lab COA (' + productInfo.labReportId + '): ' + specsSummary,
      '',
      'RETURN JSON:',
      '1. openingPitch: Full seamless 4-5 sentence natural phone pitch combining greeting, context, rate/MOQ/lab value, and a friendly WhatsApp COA question.',
      '2. stages: { greeting, valueHook, trialClose } breaking the pitch into 3 quick spoken beats.',
      '3. objections: 4 realistic objections tailored to this buyer category/transport/location with empathetic, persuasive replies citing lab specs & live loading transparency.'
    ].join('\n');
  }

  function buildQaPrompt(lead, productInfo, question, language) {
    var specsSummary = productInfo.specs
      .map(function (s) { return s.param + ': ' + s.value; })
      .join('; ');
    return [
      'You are a live call copilot for BioLink Agritech Solutions. An agent is on the phone right now and the buyer just asked a question.',
      'Give an immediate, warm, humanified, ready-to-read spoken reply in ' + language + '.',
      'Keep it conversational (2-4 sentences), empathetic, and grounded in these exact facts:',
      '- Buyer: ' + (lead.contactPerson || 'Sir') + ' at ' + (lead.companyName || 'Company') + ' (' + (lead.buyerCategory || 'Trader') + ', ' + (lead.location || 'India') + ')',
      '- Product: ' + productInfo.name + ' (' + productInfo.labReportId + ')',
      '- Specs: ' + specsSummary,
      '- Rate: Rs. ' + (lead.quotedPrice || 'Best Factory Rate') + '/Ton | MOQ: ' + productInfo.moq + ' | Transport: ' + (lead.transportTerms || 'Ex-Factory'),
      '- Packing: ' + productInfo.packing,
      '- Transparent dispatch: Live truck-loading video + weighbridge (Kanta Parchi) slip + batch COA.',
      '',
      'BUYER QUESTION: "' + question + '"',
      'Return JSON: { "answer": "exact spoken reply to read on call", "followUpTip": "short 1-line next move for the agent" }'
    ].join('\n');
  }

  function generateFallbackScript(lead, productInfo, language) {
    var name = lead.contactPerson || 'Sir';
    var company = lead.companyName || 'aapki company';
    var agent = (lead.assignedAgent || 'BioLink Team').replace(/\s*\(.*\)$/, '');
    var rate = lead.quotedPrice ? 'Rs. ' + Number(lead.quotedPrice).toLocaleString('en-IN') + '/Ton' : 'best factory rate';
    var transport = lead.transportTerms || 'Ex-Factory';
    var location = lead.location || 'aapke area';
    var vol = lead.monthlyVolume || 15;
    var keySpec = productInfo.specs[0] ? productInfo.specs[0].param + ' ' + productInfo.specs[0].value : '';
    var secondSpec = productInfo.specs[1] ? productInfo.specs[1].param + ' ' + productInfo.specs[1].value : '';
    var catCtx = getCategoryContext(lead.buyerCategory, productInfo.shortName, language);
    var benefit = getProductBenefitLine(productInfo.shortName, language);

    if (language === 'Hindi') {
      var hiGreeting = 'नमस्ते ' + name + ' जी, कैसे हैं आप? मैं ' + agent + ' बोल रहा हूँ BioLink Agritech Solutions से — क्या आपसे सिर्फ 1 मिनट बात हो सकती है?';
      var hiHook = company + ' (' + location + ') की ' + vol + ' टन मासिक ज़रूरत और ' + catCtx + ' हमारे पास ' + productInfo.shortName + ' का ताज़ा बैच तैयार है। यह ' + benefit + ' सीधा प्लांट लोडिंग रेट ' + rate + ' (' + transport + ', MOQ ' + productInfo.moq + ') रहेगा।';
      var hiClose = 'अगर आप कहें तो मैं अभी WhatsApp पर इस बैच की लैब रिपोर्ट (' + productInfo.labReportId + ') और ट्रक लोडिंग वीडियो भेज दूँ, ताकि आप टीम के साथ आराम से देख लें?';
      return {
        source: 'free-ai',
        language: language,
        openingPitch: hiGreeting + '\n\n' + hiHook + ' ' + hiClose,
        stages: { greeting: hiGreeting, valueHook: hiHook, trialClose: hiClose },
        objections: [
          {
            objection: transport === 'FOR/Delivered'
              ? 'क्या हम पहले 15 टन से कम का छोटा ट्रायल ले सकते हैं?'
              : 'ट्रांसपोर्ट अलग से क्यों है? हमें सीधा पहुँचा हुआ (FOR) रेट चाहिए।',
            reply: transport === 'FOR/Delivered'
              ? 'मैं आपकी बात समझता हूँ ' + name + ' जी। असल में 15 टन यानी एक पूरा ट्रक लेने पर ' + location + ' तक प्रति टन भाड़ा काफी कम पड़ता है। भरोसे के लिए हम पहले आपको लैब रिपोर्ट व कूरियर सैंपल भेज देंगे, और लोडिंग के समय लाइव वीडियो कॉल भी कराएंगे।'
              : 'बिल्कुल सही कहा आपने ' + name + ' जी। ' + transport + ' रखने का फायदा यह है कि भाड़े में कोई छिपा मार्जिन नहीं जुड़ता। आप बताएं तो मैं अभी अपने पैनल ट्रांसपोर्टर से ' + location + ' (PIN ' + (lead.pinCode || '') + ') का सबसे कम FOR लैंडेड रेट निकलवा कर WhatsApp कर देता हूँ।'
          },
          {
            objection: 'बिना माल देखे क्वालिटी पर भरोसा कैसे करें?',
            reply: 'आपकी चिंता जायज़ है सर। हमारे हर लॉट के साथ ' + productInfo.labReportId + ' लैब रिपोर्ट (' + keySpec + ', ' + secondSpec + ') मिलती है, और जब ट्रक लोड होता है तब लाइव वीडियो व कांटा पर्ची तुरंत भेजी जाती है।'
          },
          {
            objection: 'लोकल सप्लायर इससे कम भाव दे रहा है।',
            reply: 'सर, सस्ते माल में अक्सर नमी (Moisture) ज़्यादा होती है जिससे असली पोषक तत्व कम मिलते हैं और वजन भाड़े में पैसा बर्बाद होता है। हमारा ' + productInfo.shortName + ' प्रमाणित ' + keySpec + ' के साथ आता है — एक बार दोनों की लैब रिपोर्ट मिला लीजिए।'
          },
          {
            objection: 'पेमेंट और क्रेडिट की क्या व्यवस्था रहेगी?',
            reply: 'पहले ऑर्डर में आप पूरी पारदर्शिता देख सकें इसलिए हम लोडिंग और कांटा पर्ची की लाइव पुष्टि के बाद ही बैलेंस लेते हैं। नियमित सप्लाई शुरू होने के बाद आपसी सहमति से आसान टर्म्स तय कर सकते हैं।'
          }
        ]
      };
    }

    if (language === 'English') {
      var enGreeting = 'Hello ' + name + ', hope you are having a good day! This is ' + agent + ' calling from BioLink Agritech Solutions — do you have just one quick minute?';
      var enHook = 'We work closely with buyers in ' + location + ', and ' + catCtx + ', our fresh lab-tested ' + productInfo.shortName + ' batch is ready for dispatch. It is ' + benefit + ' Our direct factory quote is ' + rate + ' (' + transport + ', MOQ ' + productInfo.moq + ').';
      var enClose = 'If you do not mind, may I WhatsApp you our Lab COA (' + productInfo.labReportId + ') and a quick loading video right now so your team can review it?';
      return {
        source: 'free-ai',
        language: language,
        openingPitch: enGreeting + '\n\n' + enHook + ' ' + enClose,
        stages: { greeting: enGreeting, valueHook: enHook, trialClose: enClose },
        objections: [
          {
            objection: transport === 'FOR/Delivered'
              ? 'Can we start with less than 15 Tonnes as a small trial?'
              : 'Why are transport terms ' + transport + '? Can you quote a delivered FOR rate?',
            reply: transport === 'FOR/Delivered'
              ? 'Completely understand, ' + name + '. A 15-tonne full truck keeps your per-ton freight to ' + location + ' economical so your landed cost stays sharp. To make you 100% comfortable first, we can send a courier sample plus our batch COA before you confirm.'
              : 'That makes total sense, ' + name + '. Quoting ' + transport + ' simply keeps our plant price transparent with zero freight markup. I can check with our fleet partners for ' + location + ' (PIN ' + (lead.pinCode || 'your area') + ') and send you the exact landed FOR figure on WhatsApp within 15 minutes.'
          },
          {
            objection: 'How do we verify quality before releasing payment?',
            reply: 'Fair question—every dispatch comes with batch report ' + productInfo.labReportId + ' (' + keySpec + ', ' + secondSpec + '), weighbridge slip, and live truck-loading video from our plant gate.'
          },
          {
            objection: 'A local vendor is quoting Rs. 300-500/Ton lower.',
            reply: 'Usually lower-priced lots carry extra moisture or lower active content, which raises your real cost per effective unit. Compare our verified ' + keySpec + ' and ' + secondSpec + ' side-by-side—you will see stronger yield per ton.'
          },
          {
            objection: 'Do you offer credit terms?',
            reply: 'For the first trial truck we keep it transparent against weighbridge slip and live loading confirmation; once we start your ' + vol + ' Tonnes/month cycle, we can discuss structured repeat billing.'
          }
        ]
      };
    }

    // Default: Natural Conversational Hinglish
    var hgGreeting = 'Hello ' + name + ' ji, namaste! Kaise hain aap? Main ' + agent + ' baat kar raha hoon BioLink Agritech Solutions se — aapke paas sirf 1 minute hoga baat karne ke liye?';
    var hgHook = company + ' (' + location + ') ke ' + vol + ' Ton/month requirement ke liye call kiya tha. Basically ' + catCtx + ', hamare paas fresh ' + productInfo.shortName + ' ready hai — yeh ' + benefit + ' Direct loading rate ' + rate + ' (' + transport + ', MOQ ' + productInfo.moq + ') padega, bina kisi packaging hassle ke.';
    var hgClose = 'Agar aap free hon toh main abhi WhatsApp par iski Lab Test Report (' + productInfo.labReportId + ') aur ek loading video share kar doon, aap team ke saath dekh lijiyega?';

    return {
      source: 'free-ai',
      language: 'Hinglish',
      openingPitch: hgGreeting + '\n\n' + hgHook + ' ' + hgClose,
      stages: { greeting: hgGreeting, valueHook: hgHook, trialClose: hgClose },
      objections: [
        {
          objection: transport === 'FOR/Delivered'
            ? 'Pehle trial ke liye 15 Ton se kam mil sakta hai kya?'
            : 'Transport ' + transport + ' kyun hai? Humein FOR delivered rate chahiye.',
          reply: transport === 'FOR/Delivered'
            ? 'Bilkul samajhta hoon ' + name + ' ji. Asal mein 15 Ton (ek full truck) se aapka ' + location + ' tak per-ton bhaada sabse sasta padta hai. Trust ke liye hum pehle Lab COA (' + productInfo.labReportId + ') aur chhota courier sample bhej sakte hain, aur truck loading par live video dikhate hain.'
            : 'Haan ji ' + name + ' ji, ' + transport + ' rakhne ka matlab sirf yeh hai ki hum freight par apna koi extra margin nahi jodte. Agar aap chahein toh main abhi apne transporter se ' + location + ' (PIN ' + (lead.pinCode || 'area') + ') ka exact FOR landed rate nikalwa kar WhatsApp kar deta hoon.'
        },
        {
          objection: 'Bina physical sample dekhe hum quality par trust kaise karein?',
          reply: 'Bilkul valid baat hai sir. Har batch ke saath certified Lab Test Sheet (' + keySpec + ', ' + secondSpec + ') aati hai, plus loading ke waqt aap live video call aur kanta parchi dekh kar hi satisfy ho sakte hain. Main abhi WhatsApp par report bhej raha hoon.'
        },
        {
          objection: 'Market mein local supplier thoda sasta de raha hai.',
          reply: 'Sir dekho, saste maal mein aksar moisture zyada aur ' + (productInfo.specs[0] ? productInfo.specs[0].param : 'main nutrient') + ' kam hota hai—matlab aap paani ka bhaada bhar rahe ho. Hamara ' + productInfo.shortName + ' guaranteed ' + keySpec + ' ke saath aata hai, ek baar lab report compare karke dekhiye.'
        },
        {
          objection: 'Payment terms aur credit ka kya scene rehta hai?',
          reply: 'Sir, pehle trial lot mein hum transparency ke liye live loading video aur weighbridge slip share karne ke baad balance lete hain. Jaise hi aapki monthly ' + vol + ' Ton supply regular hoti hai, hum long-term partner terms bana sakte hain.'
        }
      ]
    };
  }

  function answerBuyerQuestionOffline(lead, productInfo, question, language) {
    var q = String(question || '').toLowerCase();
    var name = lead.contactPerson || 'Sir';
    var rate = lead.quotedPrice ? 'Rs. ' + Number(lead.quotedPrice).toLocaleString('en-IN') + '/Ton' : 'best factory rate';
    var transport = lead.transportTerms || 'Ex-Factory';
    var location = lead.location || 'aapki site';
    var vol = lead.monthlyVolume || 15;
    var specsList = productInfo.specs.slice(0, 3).map(function (s) { return s.param + ' ' + s.value; }).join(', ');

    var answer = '';
    var tip = 'Offer to send Lab COA + quote on WhatsApp right after answering.';

    // Match all specific lab parameters mentioned in question
    var matchedSpecs = productInfo.specs.filter(function (s) {
      var p = s.param.toLowerCase();
      return (
        (q.includes('moisture') && p.includes('moisture')) ||
        ((q.includes('carbon') || q.includes('organic')) && p.includes('carbon')) ||
        (q.includes('ph') && p.includes('ph')) ||
        (q.includes('protein') && p.includes('protein')) ||
        (q.includes('brix') && p.includes('brix')) ||
        (q.includes('sugar') && p.includes('sugar')) ||
        (q.includes('vitamin') && p.includes('vitamin')) ||
        (q.includes('npk') && p.includes('npk')) ||
        (q.includes('aflatoxin') && p.includes('aflatoxin'))
      );
    });

    if (matchedSpecs.length) {
      var matchedText = matchedSpecs
        .map(function (s) { return s.param + ': ' + s.value + ' (' + s.standard + ')'; })
        .join(', ');
      if (language === 'Hindi') {
        answer = name + ' जी, हमारे ' + productInfo.shortName + ' (' + productInfo.labReportId + ') में ' + matchedText + ' प्रमाणित है। मैं अभी आपको पूरी लैब शीट WhatsApp कर रहा हूँ।';
      } else if (language === 'English') {
        answer = name + ', in our latest ' + productInfo.shortName + ' batch (' + productInfo.labReportId + '), the lab-verified values are ' + matchedText + '. I can WhatsApp the full test sheet right now.';
      } else {
        answer = 'Haan ji ' + name + ' ji, hamare ' + productInfo.shortName + ' (' + productInfo.labReportId + ') mein ' + matchedText + ' lab-tested milta hai. Main abhi WhatsApp par poori report bhej raha hoon.';
      }
      tip = 'Click "Send Specs via WhatsApp" immediately so buyer sees ' + matchedSpecs.map(function (s) { return s.param; }).join(' & ') + ' in writing.';
    } else if (/price|rate|cost|discount|kam|mahanga|sasta|cheap|competitor|budget/.test(q)) {
      if (language === 'Hindi') {
        answer = 'देखिए ' + name + ' जी, हमारा ' + rate + ' (' + transport + ') सीधा प्लांट-गेट रेट है जिसमें कोई बिचौलिया नहीं है। सस्ते माल में अक्सर नमी ज़्यादा होती है, जबकि हमारा ' + productInfo.shortName + ' (' + specsList + ') शुद्ध गुणवत्ता देता है। अगर आप ' + vol + '+ टन की नियमित बुकिंग करते हैं तो हम वॉल्यूम डिस्काउंट ज़रूर चेक करेंगे।';
      } else if (language === 'English') {
        answer = name + ', our ' + rate + ' (' + transport + ') is a direct plant-gate quote with zero middleman margin. Cheaper lots often carry excess moisture or lower active content, whereas you get verified ' + specsList + '. For regular ' + vol + '+ Ton monthly commitments, we can review a volume slab.';
      } else {
        answer = 'Dekhiye ' + name + ' ji, ' + rate + ' (' + transport + ') hamara direct factory rate hai bina kisi trader margin ke. Saste maal mein aksar moisture zyada hota hai, jabki yahan aapko verified ' + specsList + ' milta hai. Agar aap ' + vol + '+ Ton ka regular commitment dete hain toh main manager se best bulk slab confirm kara deta hoon.';
      }
      tip = 'Ask for their target landed price and monthly commitment to close.';
    } else if (/moq|15|trial|kam|small|less|minimum|ton/.test(q)) {
      if (language === 'Hindi') {
        answer = name + ' जी, 15 टन एक पूरा ट्रक होने से ' + location + ' तक प्रति टन भाड़ा सबसे कम पड़ता है। शुरुआत में तसल्ली के लिए हम कूरियर से फिजिकल सैंपल और पिछली बैच की लैब रिपोर्ट पहले भेज सकते हैं।';
      } else if (language === 'English') {
        answer = name + ', 15 Tonnes is one full truckload, which keeps freight per ton to ' + location + ' as low as possible. Before committing to 15 Tonnes, we can send a small courier sample and our lab COA so your team is 100% confident.';
      } else {
        answer = name + ' ji, 15 Ton ek full truck load hota hai taaki ' + location + ' tak per-ton bhaada aapke liye economical rahe. Shuruat ke trust ke liye hum pehle courier se physical sample aur Lab COA bhej sakte hain, phir aap 15T trial book kijiye.';
      }
      tip = 'Offer courier sample + COA today and confirm truck slot for next week.';
    } else if (/credit|payment|advance|udhar|bill|gst|trust|fraud/.test(q)) {
      if (language === 'Hindi') {
        answer = 'पेमेंट में पूरी पारदर्शिता रहती है ' + name + ' जी। GST बिल, लैब COA, और ट्रक लोडिंग के समय लाइव वीडियो व कांटा पर्ची भेजने के बाद ही डिस्पैच पूरा होता है। नियमित सप्लाई पर हम बेहतर पेमेंट टर्म्स भी बना लेते हैं।';
      } else if (language === 'English') {
        answer = 'Everything is 100% transparent, ' + name + ': GST invoice, batch COA, weighbridge slip, and live truck-loading video at our plant gate. Once we build a regular ' + vol + 'T/month cycle, we can discuss flexible repeat billing.';
      } else {
        answer = 'Sir payment bilkul transparent rehta hai — GST invoice, Lab COA, aur jab gaadi load hoti hai tab live video + kanta parchi WhatsApp par aati hai. Pehle trial truck ke baad regular ' + vol + 'T/month supply par hum easy repeat terms set kar sakte hain.';
      }
      tip = 'Send "Order & Dispatch Checklist" via WhatsApp if buyer sounds ready.';
    } else if (/transport|freight|for|ex-factory|delivery|time|dispatch|days|kitne din|bhada/.test(q)) {
      if (language === 'Hindi') {
        answer = 'जी, अभी कोटेशन ' + transport + ' पर है और बुकिंग कन्फर्म होने के 24-48 घंटे में ट्रक लोड हो जाता है। मैं ' + location + ' (PIN ' + (lead.pinCode || '') + ') के लिए ट्रांसपोर्टर से पक्का भाड़ा पूछकर अभी आपको बताता हूँ।';
      } else if (language === 'English') {
        answer = 'Currently the quote is ' + transport + ', and we dispatch within 24-48 hours of order confirmation. I can get the exact freight rate to ' + location + ' (PIN ' + (lead.pinCode || 'your PIN') + ') from our fleet partners in 15 minutes.';
      } else {
        answer = 'Ji ' + name + ' ji, abhi quote ' + transport + ' par hai aur confirmation ke 24-48 hours mein truck plant se dispatch ho jaata hai. Main ' + location + ' (PIN ' + (lead.pinCode || 'aapke area') + ') ke liye fleet transporter se best FOR bhaada confirm karke abhi batata hoon.';
      }
      tip = 'Verify PIN code (' + (lead.pinCode || 'ask PIN') + ') and log FOR freight follow-up.';
    } else if (/quality|lab|coa|fco|nabl|test|report|sample|pure|purity/.test(q)) {
      if (language === 'Hindi') {
        answer = name + ' जी, हमारे हर बैच की लैब टेस्ट रिपोर्ट (' + productInfo.labReportId + ') तैयार रहती है — ' + specsList + '। मैं अभी WhatsApp पर रिपोर्ट भेज रहा हूँ और अगर चाहें तो कूरियर सैंपल भी भिजवा दूँ।';
      } else if (language === 'English') {
        answer = name + ', every batch carries lab report ' + productInfo.labReportId + ' verifying ' + specsList + '. I am sharing the summary on WhatsApp right now, and we can courier a physical sample too.';
      } else {
        answer = 'Sir har batch ki certified Lab Report (' + productInfo.labReportId + ') ready rehti hai: ' + specsList + '. Main abhi WhatsApp par report bhej raha hoon, aur agar aapko sample chahiye toh courier address de dijiye.';
      }
      tip = 'Use "Send Specs via WhatsApp" button right now.';
    } else if (/use|usage|dose|dosage|benefit|fayda|difference|compare|crop|feed|pack|bag|storage/.test(q)) {
      var benefitLine = getProductBenefitLine(productInfo.shortName, language);
      if (language === 'Hindi') {
        answer = benefitLine + ' पैकिंग ' + productInfo.packing + ' में उपलब्ध है और आपके (' + (lead.buyerCategory || 'व्यापार') + ') उपयोग के लिए शानदार परिणाम देती है।';
      } else if (language === 'English') {
        answer = benefitLine + ' Packing is available in ' + productInfo.packing + ', tailored for ' + (lead.buyerCategory || 'bulk') + ' requirements.';
      } else {
        answer = 'Basically ' + name + ' ji, yeh ' + benefitLine + ' Packing ' + productInfo.packing + ' mein aati hai aur ' + (lead.buyerCategory || 'aapke') + ' use ke liye top results deti hai.';
      }
      tip = 'Confirm whether buyer prefers bulk loose loading or 50 kg bags.';
    } else {
      // Generic all-rounder fallback for any custom buyer question
      if (language === 'Hindi') {
        answer = 'अच्छा सवाल है ' + name + ' जी। हमारे ' + productInfo.shortName + ' (' + specsList + ') की दर ' + rate + ' (' + transport + ', MOQ ' + productInfo.moq + ') है। मैं आपकी इस बात की पूरी जानकारी अभी WhatsApp पर लिखित में साझा कर रहा हूँ।';
      } else if (language === 'English') {
        answer = 'Great question, ' + name + '. For ' + productInfo.shortName + ' (' + specsList + ') at ' + rate + ' (' + transport + ', MOQ ' + productInfo.moq + '), we handle that directly with full lab and dispatch documentation. Let me confirm the exact detail for ' + location + ' on WhatsApp right after this call.';
      } else {
        answer = 'Achha point pucha aapne ' + name + ' ji. Hamare ' + productInfo.shortName + ' (' + specsList + ') ka rate ' + rate + ' (' + transport + ', MOQ ' + productInfo.moq + ') hai aur iski poori clarity main aapko abhi WhatsApp par share kar deta hoon—taaki aapke paas sab kuch written mein rahe.';
      }
      tip = 'Log this custom question in Call Notes and follow up on WhatsApp.';
    }

    return {
      source: 'free-ai',
      language: language,
      answer: answer,
      followUpTip: tip
    };
  }

  async function callGeminiDirect(apiKey, model, prompt, schema) {
    var endpoint =
      'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(model) +
      ':generateContent?key=' +
      encodeURIComponent(apiKey);

    var res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
          responseSchema: schema
        }
      })
    });
    if (!res.ok) {
      throw new Error('Gemini API error (' + res.status + ')');
    }
    var data = await res.json();
    var text =
      data && data.candidates && data.candidates[0] &&
      data.candidates[0].content && data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
    if (!text) throw new Error('Gemini returned empty text');
    return JSON.parse(text);
  }

  async function generateCallScript(lead, productInfo, language, apiKey, modelName, netlifyAuthToken) {
    var cleanKey = String(apiKey || '').trim();
    var model = String(modelName || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
    var prompt = buildPrompt(lead, productInfo, language);

    if (netlifyAuthToken) {
      try {
        var nfRes = await fetch('/.netlify/functions/gemini', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + netlifyAuthToken
          },
          body: JSON.stringify({ mode: 'script', prompt: prompt, model: model })
        });
        if (nfRes.ok) {
          var nfData = await nfRes.json();
          return {
            source: 'gemini',
            model: nfData.model || model,
            language: language,
            openingPitch: nfData.openingPitch || '',
            stages: nfData.stages || null,
            objections: Array.isArray(nfData.objections) ? nfData.objections.slice(0, 4) : []
          };
        }
      } catch (e) {
        // Gracefully fall through to free built-in AI
      }
    }

    if (cleanKey) {
      try {
        var parsed = await callGeminiDirect(cleanKey, model, prompt, {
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
        });
        return {
          source: 'gemini',
          model: model,
          language: language,
          openingPitch: parsed.openingPitch || '',
          stages: parsed.stages || null,
          objections: Array.isArray(parsed.objections) ? parsed.objections.slice(0, 4) : []
        };
      } catch (e) {
        // Fall through cleanly to free built-in AI
      }
    }

    return generateFallbackScript(lead, productInfo, language);
  }

  async function answerBuyerQuestion(lead, productInfo, question, language, apiKey, modelName, netlifyAuthToken) {
    var cleanKey = String(apiKey || '').trim();
    var model = String(modelName || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
    var prompt = buildQaPrompt(lead, productInfo, question, language);

    if (netlifyAuthToken) {
      try {
        var nfRes = await fetch('/.netlify/functions/gemini', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + netlifyAuthToken
          },
          body: JSON.stringify({ mode: 'qa', prompt: prompt, model: model })
        });
        if (nfRes.ok) {
          var nfData = await nfRes.json();
          return {
            source: 'gemini',
            model: nfData.model || model,
            language: language,
            answer: nfData.answer || '',
            followUpTip: nfData.followUpTip || ''
          };
        }
      } catch (e) {
        // Fall back to instant free engine
      }
    }

    if (cleanKey) {
      try {
        var parsed = await callGeminiDirect(cleanKey, model, prompt, {
          type: 'OBJECT',
          properties: {
            answer: { type: 'STRING' },
            followUpTip: { type: 'STRING' }
          },
          required: ['answer', 'followUpTip']
        });
        return {
          source: 'gemini',
          model: model,
          language: language,
          answer: parsed.answer || '',
          followUpTip: parsed.followUpTip || ''
        };
      } catch (e) {
        // Fall back to instant free engine
      }
    }

    return answerBuyerQuestionOffline(lead, productInfo, question, language);
  }

  function speakText(text, language) {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) return false;
    try {
      window.speechSynthesis.cancel();
      var utter = new window.SpeechSynthesisUtterance(text);
      utter.lang = language === 'Hindi' ? 'hi-IN' : 'en-IN';
      utter.rate = 0.98;
      window.speechSynthesis.speak(utter);
      return true;
    } catch (e) {
      return false;
    }
  }

  function stopSpeaking() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  return {
    DEFAULT_MODEL: DEFAULT_MODEL,
    QUICK_QUESTIONS: QUICK_QUESTIONS,
    generateCallScript: generateCallScript,
    generateFallbackScript: generateFallbackScript,
    answerBuyerQuestion: answerBuyerQuestion,
    answerBuyerQuestionOffline: answerBuyerQuestionOffline,
    speakText: speakText,
    stopSpeaking: stopSpeaking
  };
})();
