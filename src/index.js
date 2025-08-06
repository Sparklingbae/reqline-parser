const express = require('express');
const routes = require('./routes');

const app = express();
app.use(express.json());


app.use('/', routes);


app.get('/', (req, res) => {
  res.json({ message: 'reqline parser running. POST JSON { "reqline": "..." } to this endpoint.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`reqline parser listening on port ${PORT}`);
});