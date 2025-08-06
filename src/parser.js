function validatePipeSpacing(raw) {
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '|') {
      const left = raw[i - 1];
      const right = raw[i + 1];
      if (left !== ' ' || right !== ' ') return false;
      if (raw[i - 2] === ' ') return false;
      if (raw[i + 2] === ' ') return false;
    }
  }
  return true;
}

function splitParts(raw) {
  if (raw === '') return [];
  const delim = ' | ';
  const parts = [];
  let i = 0;
  while (i < raw.length) {
    const idx = raw.indexOf(delim, i);
    if (idx === -1) {
      parts.push(raw.slice(i));
      break;
    } else {
      parts.push(raw.slice(i, idx));
      i = idx + delim.length;
    }
  }
  return parts;
}

function validateSingleSpaces(raw) {
  for (let i = 0; i < raw.length - 1; i++) {
    if (raw[i] === ' ' && raw[i + 1] === ' ') {
      return { ok: false, reason: 'Multiple spaces found where single space expected' };
    }
  }
  return { ok: true };
}

function parsePart(part) {
  const firstSpaceIdx = part.indexOf(' ');
  if (firstSpaceIdx === -1) {
    return { error: true, message: 'Missing space after keyword' };
  }
  const keyword = part.slice(0, firstSpaceIdx);
  const value = part.slice(firstSpaceIdx + 1);
  return { error: false, keyword, value };
}

function parseReqline(reqline) {
  if (typeof reqline !== 'string') throw new Error('reqline must be a string');

  if (reqline.indexOf('|') !== -1 && !validatePipeSpacing(reqline)) {
    throw new Error('Invalid spacing around pipe delimiter');
  }

  const sp = validateSingleSpaces(reqline);
  if (!sp.ok) throw new Error(sp.reason);

  const parts = splitParts(reqline);

  if (parts.length === 0 || parts[0].trim() === '') throw new Error('Missing required HTTP keyword');

  
  if (parts[0].indexOf(' ') === -1) {
    throw new Error('Missing required HTTP keyword');
  }

  const firstParsed = parsePart(parts[0]);
  if (firstParsed.error) throw new Error(firstParsed.message);

  
  if (firstParsed.keyword !== firstParsed.keyword.toUpperCase()) throw new Error('Keywords must be uppercase');

  if (firstParsed.keyword !== 'HTTP') throw new Error('Missing required HTTP keyword');

  const method = firstParsed.value;
  if (method !== method.toUpperCase()) throw new Error('HTTP method must be uppercase');
  if (method !== 'GET' && method !== 'POST') throw new Error('Invalid HTTP method. Only GET and POST are supported');

  
  if (parts.length < 2) throw new Error('Missing required URL keyword');
  if (parts[1].indexOf(' ') === -1) throw new Error('Missing required URL keyword');

  const secondParsed = parsePart(parts[1]);
  if (secondParsed.error) throw new Error(secondParsed.message);

  
  if (secondParsed.keyword !== secondParsed.keyword.toUpperCase()) throw new Error('Keywords must be uppercase');

  if (secondParsed.keyword !== 'URL') throw new Error('Missing required URL keyword');
  const url = secondParsed.value;

  let headers = {};
  let query = {};
  let body = {};
  const seen = { HTTP: true, URL: true };

  for (let i = 2; i < parts.length; i++) {
    const p = parts[i];
    const parsed = parsePart(p);
    if (parsed.error) throw new Error(parsed.message);

    const key = parsed.keyword;
    const val = parsed.value;

    if (key !== key.toUpperCase()) throw new Error('Keywords must be uppercase');

    if (key === 'HEADERS') {
      if (seen.HEADERS) throw new Error('HEADERS specified multiple times');
      seen.HEADERS = true;
      try {
        const parsedJson = JSON.parse(val);
        if (typeof parsedJson !== 'object' || parsedJson === null || Array.isArray(parsedJson)) throw new Error();
        headers = parsedJson;
      } catch (e) {
        throw new Error('Invalid JSON format in HEADERS section');
      }
    } else if (key === 'QUERY') {
      if (seen.QUERY) throw new Error('QUERY specified multiple times');
      seen.QUERY = true;
      try {
        const parsedJson = JSON.parse(val);
        if (typeof parsedJson !== 'object' || parsedJson === null || Array.isArray(parsedJson)) throw new Error();
        query = parsedJson;
      } catch (e) {
        throw new Error('Invalid JSON format in QUERY section');
      }
    } else if (key === 'BODY') {
      if (seen.BODY) throw new Error('BODY specified multiple times');
      seen.BODY = true;
      try {
        const parsedJson = JSON.parse(val);
        if (typeof parsedJson !== 'object' || parsedJson === null || Array.isArray(parsedJson)) throw new Error();
        body = parsedJson;
      } catch (e) {
        throw new Error('Invalid JSON format in BODY section');
      }
    } else {
      throw new Error('Unknown keyword: ' + key);
    }
  }

  let fullUrl = url;
  const qKeys = Object.keys(query);
  if (qKeys.length > 0) {
    const qsParts = [];
    for (let k of qKeys) {
      const v = query[k];
      qsParts.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v)));
    }
    fullUrl += (fullUrl.indexOf('?') === -1 ? '?' : '&') + qsParts.join('&');
  }

  return {
    method,
    url,
    fullUrl,
    headers,
    query,
    body
  };
}

module.exports = { parseReqline };