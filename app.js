import express from 'express';
import mustacheExpress from 'mustache-express';
import bodyParser from 'body-parser';
import router from './src/router.js';

const app = express();

// Static files & uploaded images
app.use(express.static('./public'));
app.use('/uploads', express.static('./uploads'));

// Mustache template engine
app.set('view engine', 'html');
app.engine('html', mustacheExpress(), '.html');
app.set('views', './views');

// Form data parser
app.use(bodyParser.urlencoded({ extended: true }));

// Main router
app.use('/', router);

app.listen(3000, () => console.log('Web ready in http://localhost:3000/'));