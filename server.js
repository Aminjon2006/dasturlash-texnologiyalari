require('dotenv').config({ quiet: true });
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 3000;

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`CodeStart server: http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB ulanishida xato:', err.message);
    process.exit(1);
  });
