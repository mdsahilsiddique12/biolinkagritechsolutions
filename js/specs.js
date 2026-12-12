/**
 * BioLink Agritech Solutions - Product Catalog, Lab Test Sheets & Constants
 */
window.BioLinkSpecs = (function () {
  'use strict';

  var PRODUCTS = {
    'Solid FOM': {
      name: 'Solid FOM (Fermented Organic Manure)',
      shortName: 'Solid FOM',
      moq: '15 Tonnes',
      defaultUnit: 'Ton',
      packing: 'Loose bulk / 50 kg HDPE bags (Direct truck loading, zero packaging hassle)',
      grade: 'FCO Compliant Bio-Enriched Grade',
      labReportId: 'BL-COA-FOM-2026',
      summary: 'High-carbon, weed-free fermented organic manure tested as per FCO standards.',
      specs: [
        { param: 'Organic Carbon', value: '> 14.0% (Min)', standard: 'FCO >= 14%' },
        { param: 'Moisture Content', value: '< 25.0% (Max)', standard: 'FCO <= 25%' },
        { param: 'pH (1:5 Aqueous)', value: '6.5 - 8.0', standard: 'Neutral Range' },
        { param: 'C:N Ratio', value: '< 20:1', standard: 'FCO < 20:1' },
        { param: 'Total NPK (N+P2O5+K2O)', value: '>= 1.2% - 2.5%', standard: 'Lab Verified' },
        { param: 'Conductivity (EC)', value: '< 4.0 dS/m', standard: 'Safe for Crops' },
        { param: 'Pathogens / Weed Seeds', value: 'Nil (Thermophilic)', standard: '100% Free' }
      ]
    },
    'Corn DDGS': {
      name: 'Corn DDGS (Distillers Dried Grains with Solubles)',
      shortName: 'Corn DDGS',
      moq: '15 Tonnes',
      defaultUnit: 'Ton',
      packing: '50 kg PP bags or Bulk Tipper loading',
      grade: 'Animal Feed Grade (Poultry / Cattle / Aqua)',
      labReportId: 'BL-COA-CDDGS-2026',
      summary: 'Golden-yellow high-protein Corn DDGS sourced from grain-based distilleries.',
      specs: [
        { param: 'Crude Protein (DM Basis)', value: '44% - 46%', standard: 'Feed Grade' },
        { param: 'Moisture', value: '< 10.0%', standard: 'Max 12%' },
        { param: 'Crude Fat / Oil', value: '7.5% - 9.0%', standard: 'High Energy' },
        { param: 'Crude Fiber', value: '< 7.5%', standard: 'Digestible' },
        { param: 'Total Ash', value: '< 4.5%', standard: 'Low Silica' },
        { param: 'Aflatoxin B1', value: '< 20 ppb', standard: 'Toxin Tested' }
      ]
    },
    'Rice DDGS': {
      name: 'Rice DDGS (Distillers Dried Grains with Solubles)',
      shortName: 'Rice DDGS',
      moq: '15 Tonnes',
      defaultUnit: 'Ton',
      packing: '50 kg PP bags / Bulk loading',
      grade: 'High-Protein Feed Concentrate',
      labReportId: 'BL-COA-RDDGS-2026',
      summary: 'Bypass-protein rich Rice DDGS ideal for dairy, poultry, and aqua feed mills.',
      specs: [
        { param: 'Crude Protein (DM Basis)', value: '45% - 48%', standard: 'High Bypass' },
        { param: 'Moisture', value: '< 10.5%', standard: 'Max 12%' },
        { param: 'Crude Fat', value: '4.5% - 6.0%', standard: 'Balanced' },
        { param: 'Crude Fiber', value: '< 7.0%', standard: 'Feed Spec' },
        { param: 'Sand & Silica', value: '< 1.5%', standard: 'Cleaned' },
        { param: 'Aflatoxin', value: '< 20 ppb', standard: 'Lab Certified' }
      ]
    },
    'Molasses': {
      name: 'Cane Molasses (B-Heavy / C-Grade Industrial)',
      shortName: 'Molasses',
      moq: '15 Tonnes',
      defaultUnit: 'Ton',
      packing: 'Bulk Tanker (15T - 30T) / HDPE Drums',
      grade: 'Fermentation, Cattle Feed & Bio-Manure Binder',
      labReportId: 'BL-COA-MOL-2026',
      summary: 'High-Brix viscous sugarcane molasses tested for fermentable sugars and specific gravity.',
      specs: [
        { param: 'Brix (Soluble Solids)', value: '80° - 85° Brix', standard: 'Min 78°' },
        { param: 'Total Reducing Sugars (TRS)', value: '44% - 48%', standard: 'High Sugar' },
        { param: 'Specific Gravity (20°C)', value: '1.38 - 1.42', standard: 'Dense Grade' },
        { param: 'pH', value: '5.0 - 5.8', standard: 'Stable' },
        { param: 'Sulfated Ash', value: '< 12.0%', standard: 'Standard' }
      ]
    },
    'Sea Buckthorn': {
      name: 'Sea Buckthorn (Pulp / Pomace / Bio-Extract)',
      shortName: 'Sea Buckthorn',
      moq: '15 Tonnes',
      defaultUnit: 'Ton',
      packing: 'Food/Agri-grade HDPE Drums / Cold-chain or Dried Cake',
      grade: 'Himalayan Bio-Active Grade (Nutraceutical & Agri-Input)',
      labReportId: 'BL-COA-SBT-2026',
      summary: 'Nutrient-dense Himalayan Sea Buckthorn rich in Omega fatty acids and antioxidants.',
      specs: [
        { param: 'Vitamin C Content', value: '350 - 600 mg/100g', standard: 'Batch Verified' },
        { param: 'Total Soluble Solids (TSS)', value: '9° - 12° Brix', standard: 'Pure Pulp' },
        { param: 'Moisture (Dried Pomace)', value: '< 8.0%', standard: 'Shelf Stable' },
        { param: 'pH', value: '2.8 - 3.4', standard: 'Natural Acidity' },
        { param: 'Heavy Metals / Pesticides', value: 'Below LOQ (Pass)', standard: 'NABL Tested' }
      ]
    }
  };

  var BUYER_CATEGORIES = [
    'FPO',
    'Orchard Farmer',
    'Tea Estate',
    'Industrial Buyer',
    'Trader'
  ];

  var TRANSPORT_TERMS = [
    'Ex-Factory',
    'FOR/Delivered',
    'Extra as Actuals'
  ];

  var CALL_STATUSES = [
    'Positive',
    'Follow-up Needed',
    'Negative',
    'No Answer',
    'Wrong Number'
  ];

  function getProduct(productKey) {
    return PRODUCTS[productKey] || PRODUCTS['Solid FOM'];
  }

  function normalizePhoneForWhatsApp(phone) {
    var digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10) return '91' + digits;
    if (digits.length === 11 && digits.charAt(0) === '0') return '91' + digits.slice(1);
    return digits;
  }

  function formatTelLink(phone) {
    var cleaned = String(phone || '').replace(/[^\d+]/g, '');
    if (!cleaned) return '#';
    if (cleaned.charAt(0) !== '+' && cleaned.length === 10) {
      cleaned = '+91' + cleaned;
    }
    return 'tel:' + cleaned;
  }

  function buildWhatsAppSpecsMessage(lead) {
    var prod = getProduct(lead.product);
    var priceText = lead.quotedPrice ? 'Rs. ' + Number(lead.quotedPrice).toLocaleString('en-IN') + '/Ton' : 'On Request';
    var lines = [
      'Namaste ' + (lead.contactPerson || 'Sir/Ma\'am') + ',',
      'Greetings from *BioLink Agritech Solutions*!',
      '',
      'As discussed, please find the *Lab Test Report & Commercial Quote* for *' + prod.name + '*:',
      '• *Quoted Rate:* ' + priceText,
      '• *MOQ:* ' + prod.moq,
      '• *Transport Terms:* ' + (lead.transportTerms || 'Ex-Factory'),
      '• *Packing & Dispatch:* ' + prod.packing,
      '',
      '*Lab Test Sheet Summary (' + prod.labReportId + '):*'
    ];

    prod.specs.forEach(function (s) {
      lines.push('  - ' + s.param + ': ' + s.value);
    });

    lines.push('');
    lines.push('Delivery Location: ' + (lead.location || 'As confirmed'));
    lines.push('Please let us know your required dispatch schedule or if you need a sample/COA PDF.');
    lines.push('Regards, ' + (lead.assignedAgent || 'BioLink Agritech Team'));

    return lines.join('\n');
  }

  function buildWhatsAppSpecsUrl(lead) {
    var waPhone = normalizePhoneForWhatsApp(lead.phone);
    var msg = encodeURIComponent(buildWhatsAppSpecsMessage(lead));
    return waPhone ? 'https://wa.me/' + waPhone + '?text=' + msg : 'https://wa.me/?text=' + msg;
  }

  function buildWhatsAppFollowUpUrl(lead) {
    var prod = getProduct(lead.product);
    var priceText = lead.quotedPrice ? 'Rs. ' + Number(lead.quotedPrice).toLocaleString('en-IN') + '/Ton' : 'Best Factory Rate';
    var lines = [
      'Namaste ' + (lead.contactPerson || 'Sir/Ma\'am') + ',',
      'Following up from *BioLink Agritech Solutions* regarding *' + (lead.companyName || 'your requirement') + '*.',
      '',
      'Just checking if your team reviewed our *' + prod.shortName + '* quote (' + priceText + ', ' + (lead.transportTerms || 'Ex-Factory') + ', MOQ ' + prod.moq + ').',
      'We have fresh truck-loading slots available for ' + (lead.location || 'your location') + ' this week.',
      'Let us know a good time for a quick 2-minute call or if you need a sample.',
      'Regards, ' + (lead.assignedAgent || 'BioLink Agritech Team')
    ];
    var waPhone = normalizePhoneForWhatsApp(lead.phone);
    var msg = encodeURIComponent(lines.join('\n'));
    return waPhone ? 'https://wa.me/' + waPhone + '?text=' + msg : 'https://wa.me/?text=' + msg;
  }

  function buildWhatsAppDispatchUrl(lead) {
    var prod = getProduct(lead.product);
    var priceText = lead.quotedPrice ? 'Rs. ' + Number(lead.quotedPrice).toLocaleString('en-IN') + '/Ton' : 'Confirmed Rate';
    var lines = [
      'Namaste ' + (lead.contactPerson || 'Sir/Ma\'am') + ',',
      'Thank you for confirming interest with *BioLink Agritech Solutions*!',
      '',
      '*Order & Dispatch Checklist:*',
      '1. Product: *' + prod.name + '* (' + prod.labReportId + ')',
      '2. Quantity: *' + (lead.monthlyVolume || 15) + ' Tonnes* (MOQ ' + prod.moq + ')',
      '3. Rate & Terms: *' + priceText + '* (' + (lead.transportTerms || 'Ex-Factory') + ')',
      '4. Delivery Address: ' + (lead.location || 'Confirmed') + (lead.pinCode ? ' - ' + lead.pinCode : ''),
      '',
      'Please share your *GST Certificate & Billing/Unloading Details* so we can schedule truck loading & share live weighbridge/loading video.',
      'Regards, ' + (lead.assignedAgent || 'BioLink Agritech Team')
    ];
    var waPhone = normalizePhoneForWhatsApp(lead.phone);
    var msg = encodeURIComponent(lines.join('\n'));
    return waPhone ? 'https://wa.me/' + waPhone + '?text=' + msg : 'https://wa.me/?text=' + msg;
  }

  function buildWhatsAppChatUrl(phone) {
    var waPhone = normalizePhoneForWhatsApp(phone);
    return waPhone ? 'https://wa.me/' + waPhone : 'https://wa.me/';
  }

  return {
    PRODUCTS: PRODUCTS,
    PRODUCT_LIST: Object.keys(PRODUCTS),
    BUYER_CATEGORIES: BUYER_CATEGORIES,
    TRANSPORT_TERMS: TRANSPORT_TERMS,
    CALL_STATUSES: CALL_STATUSES,
    getProduct: getProduct,
    normalizePhoneForWhatsApp: normalizePhoneForWhatsApp,
    formatTelLink: formatTelLink,
    buildWhatsAppSpecsMessage: buildWhatsAppSpecsMessage,
    buildWhatsAppSpecsUrl: buildWhatsAppSpecsUrl,
    buildWhatsAppFollowUpUrl: buildWhatsAppFollowUpUrl,
    buildWhatsAppDispatchUrl: buildWhatsAppDispatchUrl,
    buildWhatsAppChatUrl: buildWhatsAppChatUrl
  };
})();
