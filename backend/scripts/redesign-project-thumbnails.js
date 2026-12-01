require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const OUT_DIR = path.join(__dirname, '..', '..', 'frontend', 'public', 'images', 'projects', 'catalogue');
const W = 1280;
const H = 720;

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function clean(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

function truncate(value, max) {
  const text = clean(value);
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

function headline(title) {
  let text = clean(title);
  if (text.length <= 104) return text;
  const colon = text.split(':')[0].trim();
  if (colon.length >= 35 && colon.length <= 100) return colon;
  const using = text.split(/\s+using\s+/i)[0].trim();
  if (using.length >= 35 && using.length <= 100) return using;
  const cut = text.slice(0, 104);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function wrap(text, maxChars, maxLines = 4) {
  const words = clean(text).split(' ').filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > maxChars - 1) last = last.slice(0, -1);
    last = `${last.replace(/\s+\S*$/, '').trim()}…`;
    kept[maxLines - 1] = last;
    return kept;
  }
  return lines;
}

function topicType(project) {
  const text = `${project.title || ''} ${project.technology || ''} ${project.domain_name || ''} ${project.department_name || ''}`.toLowerCase();
  const rules = [
    ['blockchain', /blockchain|smart contract|solidity|cryptocurrency|ledger|certificate verification|decentralized voting/],
    ['cyber', /cyber|security|intrusion|phishing|vulnerability|fraud|firewall|penetration|threat|password|access control/],
    ['cloud', /cloud|aws|azure|devops|container|kubernetes|disaster recovery|backup/],
    ['iot', /\bot\b|iot|sensor|arduino|esp32|raspberry|thingspeak|smart home|weather monitoring|smart irrigation/],
    ['robotics', /robot|automation|drone|autonomous|vending|actuator|mechatronics/],
    ['web', /web|website|portal|dashboard|e-commerce|shopping|booking|frontend|backend|fullstack|application interface/],
    ['mobile', /mobile|android|app development|flutter|react native|kotlin/],
    ['network', /network|ns2|ns3|routing|wireless|5g|6g|wan|lan|protocol/],
    ['data', /data science|analytics|visualization|big data|business intelligence|reporting|survey|statistics|regression|forecasting|time series/],
    ['machine', /machine learning|deep learning|neural|tensorflow|keras|pytorch|cnn|nlp|classification|prediction|recommendation|generative|llm|transformer|sentiment|plagiarism|grammar|essay scoring/],
    ['vision', /image|vision|video|face|fingerprint|eye|medical image|object detection|optical|ocr|camera/],
    ['embedded', /embedded|vlsi|fpga|verilog|circuit|microcontroller|processor|chip|sensor node|electronics|electric circuit/],
    ['power', /power|electrical|voltage|current|energy|solar|grid|motor|battery|transformer|eee/],
    ['mechanical', /mechanical|thermal|fluid|cad|cam|finite element|stress|manufacturing|automobile|engine/],
    ['civil', /civil|building|structure|construction|traffic|bridge|highway|water resources|surveying/],
    ['health', /health|medical|patient|disease|diabetes|cancer|tumor|eeg|ecg|healthcare|pharma/],
    ['finance', /finance|financial|banking|accounting|gst|invoice|stock|crypto|payment|loan|budget|price|market|investment|commerce/],
    ['management', /management|hr|employee|crm|lead|supply chain|inventory|workflow|project task|business process|marketing|customer/],
    ['math', /mathematics|mathematical|numerical|optimization|graph theory|cryptography|equation|linear algebra/],
    ['stats', /statistics|statistical|probability|hypothesis|sampling|quality control|election|sports performance/],
    ['physics', /physics|quantum|optics|particle|wave|acoustic|solar energy output|projectile/],
    ['chemistry', /chemistry|chemical|molecular|compound|lab safety|water quality|pollution|periodic table|reaction/],
    ['economics', /economics|economic|inflation|gdp|unemployment|microfinance|fiscal|policy/],
    ['language', /english|language|vocabulary|translation|literature|reading comprehension|communication skill|speech-to-text/],
    ['agriculture', /agriculture|crop|farm|irrigation|yield|leaf disease/],
  ];
  for (const [type, regex] of rules) if (regex.test(text)) return type;
  return 'general';
}

function illustration(type, accent, glow) {
  const common = `stroke-linecap="round" stroke-linejoin="round"`;
  const panel = `
    <rect x="850" y="168" width="372" height="382" rx="28" fill="#0A0D2B" fill-opacity="0.72" stroke="${accent}" stroke-opacity="0.38" stroke-width="2"/>
    <circle cx="1035" cy="360" r="142" fill="${glow}" fill-opacity="0.08"/>
  `;

  const art = {
    blockchain: `
      <g ${common}>
        <path d="M930 285 L1010 240 L1090 285 L1010 330 Z M930 285 V375 L1010 420 V330 Z M1010 420 L1090 375 V285 L1010 330 Z" fill="none" stroke="${glow}" stroke-width="4"/>
        <circle cx="930" cy="285" r="10" fill="${accent}"/><circle cx="1010" cy="240" r="10" fill="${glow}"/><circle cx="1090" cy="285" r="10" fill="${accent}"/><circle cx="1010" cy="420" r="10" fill="${glow}"/><circle cx="1090" cy="375" r="10" fill="${accent}"/>
        <rect x="967" y="325" width="86" height="64" rx="10" fill="#15153F" stroke="${accent}" stroke-width="3"/>
        <path d="M985 356 L1002 373 L1037 338" fill="none" stroke="#86EFAC" stroke-width="7"/>
      </g>`,
    cyber: `
      <g ${common}>
        <path d="M1035 225 L1110 255 V325 C1110 372 1080 405 1035 422 C990 405 960 372 960 325 V255 Z" fill="#15153F" stroke="${glow}" stroke-width="4"/>
        <rect x="1000" y="315" width="70" height="58" rx="10" fill="${accent}" fill-opacity="0.35" stroke="${accent}" stroke-width="3"/>
        <path d="M1017 315 V302 C1017 287 1027 276 1035 276 C1043 276 1053 287 1053 302 V315" fill="none" stroke="${accent}" stroke-width="5"/>
        <circle cx="1035" cy="342" r="6" fill="#E0E7FF"/>
        <path d="M925 300 H960 M1110 300 H1145 M1035 195 V225" stroke="${glow}" stroke-width="3" opacity="0.65"/>
      </g>`,
    cloud: `
      <g ${common}>
        <path d="M950 330 C930 330 918 315 918 297 C918 280 931 267 948 267 C953 240 976 222 1003 222 C1032 222 1055 242 1060 270 C1087 270 1108 292 1108 318 C1108 344 1088 362 1062 362 H950 Z" fill="#15153F" stroke="${glow}" stroke-width="4"/>
        <rect x="962" y="382" width="146" height="34" rx="8" fill="${accent}" fill-opacity="0.25" stroke="${accent}" stroke-width="2"/>
        <rect x="962" y="426" width="146" height="34" rx="8" fill="${accent}" fill-opacity="0.25" stroke="${accent}" stroke-width="2"/>
        <circle cx="985" cy="399" r="5" fill="${glow}"/><circle cx="985" cy="443" r="5" fill="${glow}"/>
      </g>`,
    iot: `
      <g ${common}>
        <circle cx="1035" cy="360" r="46" fill="#15153F" stroke="${glow}" stroke-width="4"/>
        <text x="1035" y="371" text-anchor="middle" fill="#E0E7FF" font-family="Arial, sans-serif" font-size="30" font-weight="800">IoT</text>
        <g stroke="${accent}" stroke-width="4" fill="none">
          <path d="M1035 314 V255 M1035 406 V465 M989 360 H930 M1081 360 H1140"/>
        </g>
        <circle cx="1035" cy="245" r="12" fill="${accent}"/><circle cx="1035" cy="475" r="12" fill="${glow}"/><circle cx="920" cy="360" r="12" fill="${glow}"/><circle cx="1150" cy="360" r="12" fill="${accent}"/>
      </g>`,
    robotics: `
      <g ${common}>
        <path d="M925 455 H1100" stroke="${glow}" stroke-width="5"/>
        <path d="M955 455 V385 L1015 355 L1060 300" fill="none" stroke="${accent}" stroke-width="12"/>
        <circle cx="955" cy="455" r="16" fill="${glow}"/><circle cx="1015" cy="355" r="14" fill="${glow}"/>
        <rect x="1040" y="260" width="62" height="52" rx="10" fill="#15153F" stroke="${accent}" stroke-width="3" transform="rotate(18 1071 286)"/>
        <path d="M1092 305 L1112 335 M1108 285 L1140 300" stroke="${glow}" stroke-width="6"/>
      </g>`,
    web: `
      <g ${common}>
        <rect x="920" y="230" width="230" height="250" rx="16" fill="#15153F" stroke="${glow}" stroke-width="3"/>
        <path d="M920 276 H1150" stroke="${accent}" stroke-width="3"/>
        <circle cx="944" cy="253" r="5" fill="${accent}"/><circle cx="964" cy="253" r="5" fill="${glow}"/><circle cx="984" cy="253" r="5" fill="#64748B"/>
        <rect x="944" y="300" width="82" height="60" rx="8" fill="${accent}" fill-opacity="0.25"/>
        <rect x="1044" y="300" width="82" height="60" rx="8" fill="${glow}" fill-opacity="0.20"/>
        <rect x="944" y="378" width="182" height="12" rx="6" fill="${accent}" opacity="0.55"/>
        <rect x="944" y="405" width="130" height="12" rx="6" fill="${glow}" opacity="0.45"/>
      </g>`,
    mobile: `
      <g ${common}>
        <rect x="975" y="220" width="120" height="280" rx="24" fill="#15153F" stroke="${glow}" stroke-width="4"/>
        <rect x="992" y="250" width="86" height="210" rx="12" fill="#0F1238" stroke="${accent}" stroke-width="2"/>
        <rect x="1008" y="278" width="54" height="12" rx="6" fill="${accent}"/>
        <rect x="1008" y="306" width="38" height="10" rx="5" fill="${glow}" opacity="0.8"/>
        <circle cx="1035" cy="407" r="24" fill="${accent}" fill-opacity="0.35" stroke="${glow}" stroke-width="3"/>
      </g>`,
    network: `
      <g ${common}>
        <rect x="970" y="330" width="130" height="72" rx="14" fill="#15153F" stroke="${glow}" stroke-width="3"/>
        <path d="M995 355 H1075 M995 377 H1075" stroke="${accent}" stroke-width="5"/>
        <path d="M1035 330 V255 M970 366 H905 M1100 366 H1165 M1035 402 V470" stroke="${accent}" stroke-width="4"/>
        <circle cx="1035" cy="240" r="12" fill="${glow}"/><circle cx="895" cy="366" r="12" fill="${glow}"/><circle cx="1175" cy="366" r="12" fill="${glow}"/><circle cx="1035" cy="480" r="12" fill="${accent}"/>
      </g>`,
    data: `
      <g ${common}>
        <rect x="920" y="250" width="230" height="230" rx="16" fill="#15153F" stroke="${glow}" stroke-width="3"/>
        <rect x="948" y="390" width="26" height="62" rx="6" fill="${accent}"/>
        <rect x="988" y="352" width="26" height="100" rx="6" fill="${glow}"/>
        <rect x="1028" y="318" width="26" height="134" rx="6" fill="${accent}"/>
        <rect x="1068" y="370" width="26" height="82" rx="6" fill="${glow}"/>
        <path d="M948 372 L1001 340 L1041 300 L1094 330" fill="none" stroke="#E0E7FF" stroke-width="4"/>
      </g>`,
    machine: `
      <g ${common}>
        <circle cx="955" cy="285" r="13" fill="${accent}"/><circle cx="955" cy="415" r="13" fill="${glow}"/>
        <circle cx="1105" cy="260" r="13" fill="${glow}"/><circle cx="1105" cy="360" r="13" fill="${accent}"/><circle cx="1105" cy="460" r="13" fill="${glow}"/>
        <circle cx="1030" cy="360" r="18" fill="#15153F" stroke="${accent}" stroke-width="4"/>
        <path d="M968 285 L1015 348 M968 415 L1015 372 M1045 352 L1092 265 M1045 368 L1092 455" stroke="${glow}" stroke-width="3" opacity="0.8"/>
        <path d="M920 485 C970 455 1000 470 1040 430 C1080 390 1110 410 1150 375" fill="none" stroke="${accent}" stroke-width="4"/>
      </g>`,
    vision: `
      <g ${common}>
        <rect x="925" y="230" width="230" height="190" rx="18" fill="#15153F" stroke="${glow}" stroke-width="3"/>
        <circle cx="1040" cy="315" r="62" fill="none" stroke="${accent}" stroke-width="3" stroke-dasharray="9 9"/>
        <circle cx="1018" cy="305" r="6" fill="#E0E7FF"/><circle cx="1062" cy="305" r="6" fill="#E0E7FF"/>
        <path d="M1022 342 C1034 353 1050 350 1060 338" fill="none" stroke="#E0E7FF" stroke-width="4"/>
        <path d="M925 270 H970 M1110 270 H1155 M925 380 H970 M1110 380 H1155" stroke="${glow}" stroke-width="5"/>
      </g>`,
    embedded: `
      <g ${common}>
        <rect x="945" y="260" width="180" height="180" rx="14" fill="#15153F" stroke="${glow}" stroke-width="3"/>
        <rect x="985" y="300" width="100" height="100" rx="10" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="3"/>
        <path d="M945 300 H985 M945 340 H985 M945 380 H985 M1085 300 H1125 M1085 340 H1125 M1085 380 H1125 M985 260 V300 M1035 260 V300 M1085 260 V300 M985 400 V440 M1035 400 V440 M1085 400 V440" stroke="${glow}" stroke-width="4"/>
      </g>`,
    power: `
      <g ${common}>
        <path d="M1035 220 L970 430 H1100 Z" fill="none" stroke="${glow}" stroke-width="4"/>
        <path d="M995 330 H1075 M980 380 H1090 M1010 280 H1060" stroke="${accent}" stroke-width="4"/>
        <path d="M1045 245 L1015 340 H1045 L1020 425 L1080 310 H1048 Z" fill="${accent}" fill-opacity="0.65"/>
        <path d="M925 455 H1145" stroke="${glow}" stroke-width="5"/>
      </g>`,
    mechanical: `
      <g ${common}>
        <circle cx="1035" cy="355" r="92" fill="none" stroke="${accent}" stroke-width="16" stroke-dasharray="24 18"/>
        <circle cx="1035" cy="355" r="44" fill="#15153F" stroke="${glow}" stroke-width="5"/>
        <circle cx="1035" cy="355" r="14" fill="${glow}"/>
        <path d="M925 250 H1145 M925 465 H1145 M960 215 V500 M1110 215 V500" stroke="${glow}" stroke-width="2" opacity="0.35"/>
      </g>`,
    civil: `
      <g ${common}>
        <path d="M930 445 H1140 M960 445 V280 H1110 V445 M960 340 H1110 M1020 280 V445 M1080 340 V445" fill="none" stroke="${glow}" stroke-width="4"/>
        <path d="M940 280 L1035 225 L1130 280" fill="none" stroke="${accent}" stroke-width="5"/>
        <rect x="975" y="370" width="30" height="75" fill="${accent}" fill-opacity="0.35"/>
        <rect x="1045" y="370" width="30" height="75" fill="${glow}" fill-opacity="0.30"/>
      </g>`,
    health: `
      <g ${common}>
        <path d="M1035 445 C950 390 925 335 950 290 C975 245 1025 265 1035 295 C1045 265 1095 245 1120 290 C1145 335 1120 390 1035 445 Z" fill="${accent}" fill-opacity="0.35" stroke="${glow}" stroke-width="4"/>
        <path d="M930 360 H985 L1005 325 L1030 395 L1055 345 L1075 360 H1140" fill="none" stroke="#E0E7FF" stroke-width="5"/>
      </g>`,
    finance: `
      <g ${common}>
        <rect x="930" y="250" width="210" height="220" rx="16" fill="#15153F" stroke="${glow}" stroke-width="3"/>
        <path d="M958 410 H1112 M958 410 V290" stroke="${accent}" stroke-width="4"/>
        <path d="M975 380 L1015 340 L1048 360 L1100 295" fill="none" stroke="${glow}" stroke-width="5"/>
        <circle cx="1060" cy="260" r="26" fill="${accent}" fill-opacity="0.40" stroke="${accent}" stroke-width="3"/>
        <text x="1060" y="270" text-anchor="middle" fill="#E0E7FF" font-family="Arial, sans-serif" font-size="25" font-weight="800">₹</text>
      </g>`,
    management: `
      <g ${common}>
        <rect x="930" y="250" width="210" height="220" rx="16" fill="#15153F" stroke="${glow}" stroke-width="3"/>
        <rect x="958" y="282" width="60" height="50" rx="9" fill="${accent}" fill-opacity="0.30" stroke="${accent}" stroke-width="2"/>
        <rect x="1052" y="282" width="60" height="50" rx="9" fill="${glow}" fill-opacity="0.25" stroke="${glow}" stroke-width="2"/>
        <rect x="958" y="370" width="154" height="12" rx="6" fill="${accent}" opacity="0.55"/>
        <rect x="958" y="398" width="110" height="12" rx="6" fill="${glow}" opacity="0.45"/>
        <path d="M1018 307 H1052" stroke="${glow}" stroke-width="4"/>
      </g>`,
    math: `
      <g ${common}>
        <path d="M940 255 H1130 M940 320 H1130 M940 385 H1130 M940 450 H1130 M970 220 V480 M1050 220 V480 M1130 220 V480" stroke="${glow}" stroke-width="2" opacity="0.30"/>
        <text x="1035" y="330" text-anchor="middle" fill="#E0E7FF" font-family="Georgia, serif" font-size="52" font-weight="700">Σ f(x)</text>
        <text x="1035" y="410" text-anchor="middle" fill="${accent}" font-family="Georgia, serif" font-size="40">∫ ∇ ≤</text>
      </g>`,
    stats: `
      <g ${common}>
        <path d="M930 440 H1140 M950 440 C980 330 1090 330 1120 440" fill="none" stroke="${glow}" stroke-width="4"/>
        <path d="M985 440 L985 390 M1035 440 V350 M1085 440 V390" stroke="${accent}" stroke-width="5"/>
        <circle cx="1035" cy="350" r="7" fill="${accent}"/>
        <path d="M930 480 H1140" stroke="${accent}" stroke-width="2" opacity="0.35"/>
      </g>`,
    physics: `
      <g ${common}>
        <ellipse cx="1035" cy="350" rx="110" ry="40" fill="none" stroke="${accent}" stroke-width="4" transform="rotate(-25 1035 350)"/>
        <ellipse cx="1035" cy="350" rx="110" ry="40" fill="none" stroke="${glow}" stroke-width="4" transform="rotate(35 1035 350)"/>
        <circle cx="1035" cy="350" r="18" fill="${glow}"/>
        <circle cx="948" cy="300" r="9" fill="${accent}"/><circle cx="1122" cy="400" r="9" fill="${accent}"/>
      </g>`,
    chemistry: `
      <g ${common}>
        <path d="M1005 250 H1065 V315 L1105 405 C1115 425 1100 445 1078 445 H992 C970 445 955 425 965 405 L1005 315 Z" fill="#15153F" stroke="${glow}" stroke-width="4"/>
        <path d="M985 405 H1085" stroke="${accent}" stroke-width="14" opacity="0.55"/>
        <circle cx="1020" cy="420" r="7" fill="${glow}"/><circle cx="1055" cy="430" r="5" fill="${accent}"/>
        <circle cx="1035" cy="280" r="10" fill="${accent}"/>
      </g>`,
    economics: `
      <g ${common}>
        <path d="M940 430 H1140 M960 430 V270" stroke="${glow}" stroke-width="4"/>
        <path d="M980 390 C1020 370 1035 320 1070 330 C1100 340 1110 285 1140 265" fill="none" stroke="${accent}" stroke-width="5"/>
        <circle cx="980" cy="390" r="7" fill="${accent}"/><circle cx="1070" cy="330" r="7" fill="${glow}"/><circle cx="1140" cy="265" r="7" fill="${accent}"/>
        <text x="985" y="260" fill="#E0E7FF" font-family="Arial, sans-serif" font-size="24" font-weight="700">GDP</text>
      </g>`,
    language: `
      <g ${common}>
        <rect x="935" y="245" width="170" height="210" rx="14" fill="#15153F" stroke="${glow}" stroke-width="3"/>
        <path d="M965 295 H1075 M965 330 H1055 M965 365 H1080 M965 400 H1035" stroke="${accent}" stroke-width="6"/>
        <path d="M1085 250 L1140 290 H1115 V335 L1078 305 Z" fill="${glow}" fill-opacity="0.35" stroke="${glow}" stroke-width="2"/>
      </g>`,
    agriculture: `
      <g ${common}>
        <path d="M1035 455 C1035 390 1035 340 1035 295" stroke="${glow}" stroke-width="6"/>
        <path d="M1035 345 C985 345 965 315 965 275 C1015 275 1035 305 1035 345 Z" fill="${accent}" fill-opacity="0.45" stroke="${accent}" stroke-width="3"/>
        <path d="M1035 380 C1085 380 1105 350 1105 310 C1055 310 1035 340 1035 380 Z" fill="${glow}" fill-opacity="0.35" stroke="${glow}" stroke-width="3"/>
        <path d="M925 455 H1145" stroke="${accent}" stroke-width="5"/>
      </g>`,
    general: `
      <g ${common}>
        <rect x="920" y="250" width="230" height="220" rx="16" fill="#15153F" stroke="${glow}" stroke-width="3"/>
        <circle cx="1035" cy="360" r="60" fill="${accent}" fill-opacity="0.25" stroke="${accent}" stroke-width="4"/>
        <path d="M985 360 H1085 M1035 310 V410" stroke="${glow}" stroke-width="6"/>
      </g>`,
  };

  return panel + (art[type] || art.general);
}

function svgFor(project) {
  const type = topicType(project);
  const accents = [
    { accent: '#60A5FA', glow: '#818CF8' },
    { accent: '#818CF8', glow: '#22D3EE' },
    { accent: '#A78BFA', glow: '#60A5FA' },
    { accent: '#38BDF8', glow: '#8B5CF6' },
  ];
  const palette = accents[Number(project.id) % accents.length];
  const titleLines = wrap(headline(project.title), 31, 4);
  const lineHeight = 54;
  const startY = 250 + (4 - titleLines.length) * 20;
  const titleSvg = titleLines.map((line, index) => `<tspan x="72" y="${startY + index * lineHeight}">${esc(line)}</tspan>`).join('');
  const domain = clean(project.domain_name || project.department_name || project.category_name || 'IEEE Project');
  const techLabel = truncate(project.technology || 'As per requirement', 92);
  const code = clean(project.project_code || `PROJECT_${project.id}`);
  const safeType = type.toUpperCase();

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(project.title)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#050A1F"/>
      <stop offset="52%" stop-color="#111A45"/>
      <stop offset="100%" stop-color="#241A55"/>
    </linearGradient>
    <radialGradient id="halo" cx="84%" cy="24%" r="70%">
      <stop offset="0%" stop-color="${palette.glow}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${palette.glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="title" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#DBEAFE"/>
    </linearGradient>
    <pattern id="grid" width="52" height="52" patternUnits="userSpaceOnUse">
      <path d="M52 0 H0 V52" fill="none" stroke="#A78BFA" stroke-opacity="0.08" stroke-width="1"/>
    </pattern>
    <clipPath id="titleClip"><rect x="56" y="190" width="760" height="370" rx="8"/></clipPath>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#halo)"/>
  <rect width="${W}" height="${H}" fill="url(#grid)"/>

  <g font-family="Arial, Helvetica, sans-serif">
    <rect x="64" y="54" width="350" height="40" rx="20" fill="#070B25" fill-opacity="0.78" stroke="${palette.accent}" stroke-opacity="0.55"/>
    <text x="88" y="81" fill="#E0E7FF" font-size="18" font-weight="700" letter-spacing="1.4">IEEE PROJECTS MADURAI • 2028</text>
    <text x="72" y="132" fill="${palette.accent}" font-size="20" font-weight="700" letter-spacing="1.1">${esc(domain.toUpperCase())} · ${esc(safeType)}</text>

    <rect x="960" y="54" width="256" height="40" rx="20" fill="#070B25" fill-opacity="0.78" stroke="${palette.glow}" stroke-opacity="0.45"/>
    <text x="1088" y="81" text-anchor="middle" fill="#DBEAFE" font-size="19" font-weight="700" letter-spacing="1">${esc(code)}</text>

    <rect x="64" y="204" width="5" height="330" rx="3" fill="${palette.accent}"/>
    <g clip-path="url(#titleClip)">
      <text font-family="Arial, Helvetica, sans-serif" font-size="42" font-weight="800" fill="url(#title)">${titleSvg}</text>
    </g>

    ${illustration(type, palette.accent, palette.glow)}

    <rect x="48" y="612" width="1184" height="66" rx="18" fill="#070B25" fill-opacity="0.82" stroke="${palette.glow}" stroke-opacity="0.35"/>
    <text x="72" y="654" fill="#E0E7FF" font-size="19">TECHNOLOGIES · ${esc(techLabel)}</text>
    <text x="1208" y="654" text-anchor="end" fill="${palette.glow}" font-size="17" font-weight="700">FINAL YEAR PROJECT</text>
  </g>
</svg>
`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
  try {
    const [rows] = await conn.query(`
      SELECT p.id, p.project_code, p.title, p.technology,
             d.name AS domain_name, dept.name AS department_name, c.name AS category_name
      FROM projects p
      LEFT JOIN domains d ON d.id = p.domain_id
      LEFT JOIN departments dept ON dept.id = p.department_id
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.status = 1
      ORDER BY p.id
    `);
    for (const project of rows) {
      const fileName = `project-${project.id}.svg`;
      fs.writeFileSync(path.join(OUT_DIR, fileName), svgFor(project), 'utf8');
      await conn.query('UPDATE projects SET image_url = ? WHERE id = ?', [`/images/projects/catalogue/${fileName}`, project.id]);
    }
    console.log(`Generated ${rows.length} project thumbnails in ${OUT_DIR}`);
  } finally {
    await conn.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
