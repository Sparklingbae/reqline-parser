const express = require('express');
const axios = require('axios');
const { parseReqline } = require('./parser');

const router = express.Router();

router.post('/', async (req, res) => {
  const body = req.body || {};
  const reqline = body.reqline;

  if (reqline === undefined) {
    return res.status(400).json({ error: true, message: 'Missing reqline in request body' });
  }

  let parsed;
  try {
    parsed = parseReqline(reqline);
  } catch (err) {
    
    return res.status(400).json({ error: true, message: err.message });
  }

  // Build axios config
  const axiosConfig = {
    method: parsed.method.toLowerCase(),
    url: parsed.fullUrl,
    headers: parsed.headers || {},
    timeout: 30000
  };
  if (parsed.method === 'POST') {
    axiosConfig.data = parsed.body;
  }

  const request_start_timestamp = Date.now();
  try {
    const response = await axios(axiosConfig);
    const request_stop_timestamp = Date.now();
    const duration = request_stop_timestamp - request_start_timestamp;

    return res.status(200).json({
      request: {
        query: parsed.query,
        body: parsed.body,
        headers: parsed.headers,
        full_url: parsed.fullUrl
      },
      response: {
        http_status: response.status,
        duration: duration,
        request_start_timestamp: request_start_timestamp,
        request_stop_timestamp: request_stop_timestamp,
        response_data: response.data
      }
    });
  } catch (err) {
    const request_stop_timestamp = Date.now();
    const duration = request_stop_timestamp - request_start_timestamp;

    
    const remoteStatus = err.response ? err.response.status : null;
    const remoteData = err.response ? err.response.data : { message: err.message };

    
    return res.status(200).json({
      request: {
        query: parsed.query,
        body: parsed.body,
        headers: parsed.headers,
        full_url: parsed.fullUrl
      },
      response: {
        http_status: remoteStatus,
        duration: duration,
        request_start_timestamp: request_start_timestamp,
        request_stop_timestamp: request_stop_timestamp,
        response_data: remoteData
      }
    });
  }
});

module.exports = router;